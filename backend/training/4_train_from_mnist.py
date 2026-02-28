"""
Sign Language MNIST - CNN Trainer
===================================
Trains a Convolutional Neural Network on the Sign MNIST CSV dataset.

Dataset format:  label, pixel1 ... pixel784  (28x28 grayscale, values 0-255)
Labels:          0-24  -> A-Y  (J=9 and Z=25 skipped - require motion)
Output model:    backend/model.h5   (replaces the LSTM model)

Run from the 'training' directory:
    cd "d:\\sign language detection\\backend\\training"
    python 4_train_from_mnist.py
"""

import os
import sys
import numpy as np
import pandas as pd
import tensorflow as tf
from tensorflow.keras.models import Sequential

# ──────────────────────────────────────────────────────────────
#  PATHS
# ──────────────────────────────────────────────────────────────
TRAIN_CSV = os.path.join('..', '..', 'datasets', 'sign_mnist_train.csv')
TEST_CSV  = os.path.join('..', '..', 'datasets', 'sign_mnist_test.csv')
MODEL_OUT = os.path.join('..', 'model.h5')

# Verify files exist
for f in [TRAIN_CSV, TEST_CSV]:
    if not os.path.exists(f):
        print(f"❌  File not found: {os.path.abspath(f)}")
        sys.exit(1)

# ──────────────────────────────────────────────────────────────
#  LABEL MAP  (Sign MNIST: 0=A … 24=Y, skipping J=9, Z=25)
# ──────────────────────────────────────────────────────────────
# Build sorted list of actual labels present in dataset
print("[1/6] Reading dataset...")
train_df = pd.read_csv(TRAIN_CSV)
test_df  = pd.read_csv(TEST_CSV)

ALL_LABELS = sorted(int(x) for x in train_df['label'].unique())
NUM_CLASSES = len(ALL_LABELS)

# Map each dataset label -> contiguous index (in case labels aren't 0-based)
label_to_idx = {lbl: idx for idx, lbl in enumerate(ALL_LABELS)}
idx_to_letter = {idx: chr(65 + ALL_LABELS[idx]) for idx in range(NUM_CLASSES)}

print(f"    Train samples : {len(train_df):,}")
print(f"    Test  samples : {len(test_df):,}")
print(f"    Classes       : {NUM_CLASSES}  -> {[idx_to_letter[i] for i in range(NUM_CLASSES)]}")

# ──────────────────────────────────────────────────────────────
#  PERFORMANCE OPTIMIZATION
# ──────────────────────────────────────────────────────────────
try:
    from tensorflow.keras import mixed_precision
    # Set mixed precision if GPU is available
    if len(tf.config.list_physical_devices('GPU')) > 0:
        mixed_precision.set_global_policy('mixed_float16')
        print("[OK] Mixed precision enabled (float16)")
except Exception as e:
    print(f"[WARNING] Could not set mixed precision: {e}")

# ──────────────────────────────────────────────────────────────
#  PREPROCESS (Optimized with tf.data)
# ──────────────────────────────────────────────────────────────
print("[2/6] Preprocessing and building tf.data pipeline...")

def df_to_dataset(df, shuffle=True, batch_size=128):
    df = df.copy()
    labels = df.pop('label').map(label_to_idx).values
    pixels = df.values.astype('float32') / 255.0
    X = pixels.reshape(-1, 28, 28, 1)
    
    ds = tf.data.Dataset.from_tensor_slices((X, labels))
    if shuffle:
        ds = ds.shuffle(buffer_size=len(df))
    ds = ds.batch(batch_size).prefetch(tf.data.AUTOTUNE)
    return ds

BATCH_SIZE = 128
train_ds = df_to_dataset(train_df, shuffle=True, batch_size=BATCH_SIZE)
test_ds  = df_to_dataset(test_df,  shuffle=False, batch_size=BATCH_SIZE)

print(f"    Batch Size    : {BATCH_SIZE}")

# ──────────────────────────────────────────────────────────────
#  DATA AUGMENTATION (Integrated into layers for speed)
# ──────────────────────────────────────────────────────────────
print("[3/6] Building augmentation layers...")
from tensorflow.keras import layers

data_augmentation = Sequential([
    layers.RandomRotation(0.05),
    layers.RandomTranslation(0.1, 0.1),
    layers.RandomZoom(0.1),
    layers.RandomContrast(0.1),
])

# ──────────────────────────────────────────────────────────────
#  MODEL ARCHITECTURE
# ──────────────────────────────────────────────────────────────
print("[4/6] Building CNN model...")
from tensorflow.keras.layers import (
    Conv2D, MaxPooling2D, BatchNormalization,
    Flatten, Dense, Dropout, Input
)
from tensorflow.keras.optimizers import Adam

model = Sequential([
    Input(shape=(28, 28, 1)),
    data_augmentation,
    
    # Block 1
    Conv2D(32, (3, 3), activation='relu', padding='same'),
    BatchNormalization(),
    Conv2D(32, (3, 3), activation='relu', padding='same'),
    BatchNormalization(),
    MaxPooling2D(2, 2),
    Dropout(0.2),

    # Block 2
    Conv2D(64, (3, 3), activation='relu', padding='same'),
    BatchNormalization(),
    Conv2D(64, (3, 3), activation='relu', padding='same'),
    BatchNormalization(),
    MaxPooling2D(2, 2),
    Dropout(0.2),

    # Block 3
    Conv2D(128, (3, 3), activation='relu', padding='same'),
    BatchNormalization(),
    MaxPooling2D(2, 2),
    Dropout(0.3),

    # Classifier head
    Flatten(),
    Dense(512, activation='relu'),
    BatchNormalization(),
    Dropout(0.4),
    Dense(256, activation='relu'),
    Dropout(0.3),
    # Use float32 for output layer if using mixed precision
    Dense(NUM_CLASSES, activation='softmax', dtype='float32')
])

model.compile(
    optimizer=Adam(learning_rate=2e-3), # Slightly higher LR for faster convergence
    loss='sparse_categorical_crossentropy', # Using sparse for labels
    metrics=['accuracy']
)
model.summary()

# ──────────────────────────────────────────────────────────────
#  CALLBACKS
# ──────────────────────────────────────────────────────────────
from tensorflow.keras.callbacks import (
    EarlyStopping, ReduceLROnPlateau, ModelCheckpoint
)

callbacks = [
    EarlyStopping(monitor='val_accuracy', patience=10, 
                  restore_best_weights=True, verbose=1),
    ReduceLROnPlateau(monitor='val_loss', factor=0.5, 
                      patience=5, min_lr=1e-6, verbose=1),
    ModelCheckpoint(MODEL_OUT, monitor='val_accuracy', 
                    save_best_only=True, verbose=1),
]

# ──────────────────────────────────────────────────────────────
#  TRAIN
# ──────────────────────────────────────────────────────────────
print("[5/6] Training with optimized pipeline...")
EPOCHS = 40

history = model.fit(
    train_ds,
    epochs=EPOCHS,
    validation_data=test_ds,
    callbacks=callbacks,
    verbose=1,
)

# ──────────────────────────────────────────────────────────────
#  EVALUATE & SAVE
# ──────────────────────────────────────────────────────────────
print("[6/6] Evaluating...")
loss, acc = model.evaluate(X_test, y_test, verbose=0)
print(f"\n{'='*50}")
print(f"  Test Accuracy : {acc * 100:.2f}%")
print(f"  Test Loss     : {loss:.4f}")
print(f"  Model saved   : {os.path.abspath(MODEL_OUT)}")
print(f"{'='*50}")

# ──────────────────────────────────────────────────────────────
#  SAVE LABEL MAPPING alongside model for reference
# ──────────────────────────────────────────────────────────────
import json
mapping_path = os.path.join('..', 'label_map.json')
mapping_data = {
    "type": "sign_mnist_cnn",
    "num_classes": NUM_CLASSES,
    "label_to_idx": {str(k): v for k, v in label_to_idx.items()},
    "idx_to_letter": {str(k): v for k, v in idx_to_letter.items()},
    "all_labels": ALL_LABELS,
}
with open(mapping_path, 'w') as f:
    json.dump(mapping_data, f, indent=2)
print(f"  Label map     : {os.path.abspath(mapping_path)}")
print("\n✅  Done! Restart the Django backend to load the new model.")
print("   Sign support  :", [idx_to_letter[i] for i in range(NUM_CLASSES)])
