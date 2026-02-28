---
description: How to train the Sign Language Detection Model using the Sign MNIST dataset
---

# Training the Sign Language Model

The project uses the **Sign MNIST** dataset (24 ASL letters A–Y, excluding J & Z which require motion).  
A CNN is trained to classify 28×28 grayscale hand-sign images.

---

## Prerequisites

Make sure the backend virtual environment is active and requirements are installed.

```bash
cd "d:\sign language detection\backend"
venv\Scripts\activate
pip install -r requirements.txt
```

---

## Step 1 — Train from Sign MNIST Dataset

The dataset CSVs are already in `datasets/` folder.  
Run the trainer from the `training/` directory:

```bash
cd "d:\sign language detection\backend\training"
python 4_train_from_mnist.py
```

**What happens:**
- Reads `datasets/sign_mnist_train.csv` (27,455 samples) and `sign_mnist_test.csv` (7,172 samples)
- Trains a CNN with data augmentation (rotation, shift, zoom)
- Uses **EarlyStopping** — stops automatically when accuracy plateaus (typically 20–40 epochs)
- Saves the best model to `backend/model.h5`
- Saves label mapping to `backend/label_map.json`

Expected accuracy: **95–99%** on the test set.

---

## Step 2 — Restart Backend

Stop the running backend (Ctrl+C) then start it again:

```bash
cd "d:\sign language detection\backend"
python manage.py runserver
```

The app will now use the trained CNN model to classify live hand-sign images.

---

## Step 3 — Using the App

1. Open the frontend (`npm run dev` from the root directory)
2. Log in / register
3. Go to **Neural Link** tab → click **Open Camera**
4. Show any of the 24 ASL letters (**A–Y, excluding J & Z**) to the camera
5. The model will classify the letter every 3.5 seconds

---

## Optional — Collect Your Own Data (Custom Signs)

To record **custom signs** (e.g., extra words like `hello`, `thanks`) using your webcam:

```bash
cd "d:\sign language detection\backend\training"
python 1_collect_data.py
```

Then train the LSTM model on keypoint sequences:

```bash
python 2_train_model.py
```

---

## File Overview

| File | Purpose |
|------|---------|
| `training/4_train_from_mnist.py` | **Main trainer** — CNN on Sign MNIST CSV |
| `training/1_collect_data.py` | Collect webcam keypoints (custom signs) |
| `training/2_train_model.py` | Train LSTM on collected keypoints |
| `training/3_generate_dataset.py` | Generate synthetic keypoint data (no webcam) |
| `backend/model.h5` | Trained model (created after training) |
| `backend/label_map.json` | Label→letter mapping (created after training) |
| `datasets/sign_mnist_train.csv` | 27,455 training images |
| `datasets/sign_mnist_test.csv` | 7,172 test images |
