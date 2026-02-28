import cv2
import numpy as np
import os
import base64
import json
from io import BytesIO
from django.conf import settings

# ──────────────────────────────────────────────────────────────
#  MediaPipe Tasks API  (mediapipe >= 0.10.x)
#  mp.solutions was removed; use mp.tasks.vision instead.
# ──────────────────────────────────────────────────────────────
try:
    import mediapipe as mp
    from mediapipe.tasks import python as mp_python
    from mediapipe.tasks.python import vision as mp_vision
    from mediapipe.tasks.python.components.containers import NormalizedLandmark

    BaseOptions        = mp_python.BaseOptions
    HandLandmarker     = mp_vision.HandLandmarker
    HandLandmarkerOptions = mp_vision.HandLandmarkerOptions
    VisionRunningMode  = mp_vision.RunningMode
    MP_IMAGE           = mp.Image
    MP_IMAGE_FORMAT    = mp.ImageFormat

    mp_available = True
    print("[utils] MediaPipe Tasks API loaded successfully.")

except Exception as _mp_err:
    mp_available = False
    HandLandmarker = None
    print(f"[utils] MediaPipe not available: {_mp_err}")

# ──────────────────────────────────────────────────────────────
#  TensorFlow (optional)
# ──────────────────────────────────────────────────────────────
try:
    import tensorflow as tf
except ImportError:
    tf = None

# ──────────────────────────────────────────────────────────────
#  gTTS (optional)
# ──────────────────────────────────────────────────────────────
try:
    from gtts import gTTS
except ImportError:
    gTTS = None

# ──────────────────────────────────────────────────────────────
#  Label Mapping — Unified 32 Actions
# ──────────────────────────────────────────────────────────────
ACTIONS = [
    '0', '1', '2', '3', '4', '5', '6', '7', '8', '9',
    'hello', 'thanks', 'iloveyou', 'imissyou', 'yes', 'no',
    'help', 'please', 'sorry', 'good', 'bad',
    'namaste', 'water', 'food', 'stop', 'come', 'bye', 'friend', 'happy',
    'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'L', 'V', 'O', 'Y',
]

IDX_TO_LABEL = {i: label for i, label in enumerate(ACTIONS)}
MODEL_TYPE   = 'isl_lstm_sequential'
print(f"[utils] Model type : {MODEL_TYPE}")
print(f"[utils] Signs      : {ACTIONS}")


# ──────────────────────────────────────────────────────────────
#  MediaPipe landmark connections for manual drawing
#  (tasks API doesn't include drawing_utils)
# ──────────────────────────────────────────────────────────────
_HAND_CONNECTIONS = [
    (0, 1), (1, 2), (2, 3), (3, 4),          # thumb
    (0, 5), (5, 6), (6, 7), (7, 8),          # index
    (5, 9), (9, 10), (10, 11), (11, 12),     # middle
    (9, 13), (13, 14), (14, 15), (15, 16),   # ring
    (13, 17), (17, 18), (18, 19), (19, 20),  # pinky
    (0, 17),                                  # palm
]


def _draw_landmarks(image_bgr, landmarks):
    """Draw hand landmarks + connections on a BGR image in-place."""
    h, w = image_bgr.shape[:2]
    pts = [(int(lm.x * w), int(lm.y * h)) for lm in landmarks]

    # Connections
    for start, end in _HAND_CONNECTIONS:
        cv2.line(image_bgr, pts[start], pts[end], (255, 255, 255), 2, cv2.LINE_AA)

    # Joints
    for pt in pts:
        cv2.circle(image_bgr, pt, 5, (0, 230, 230), -1, cv2.LINE_AA)
        cv2.circle(image_bgr, pt, 5, (255, 255, 255), 1, cv2.LINE_AA)


# ──────────────────────────────────────────────────────────────
#  Helper — preprocess a hand-region image for the CNN
# ──────────────────────────────────────────────────────────────
def preprocess_for_cnn(bgr_image):
    """
    Resize BGR image to 28×28, convert to greyscale, normalise to [0,1].
    Returns ndarray shape (1, 28, 28, 1).
    """
    gray    = cv2.cvtColor(bgr_image, cv2.COLOR_BGR2GRAY)
    resized = cv2.resize(gray, (28, 28), interpolation=cv2.INTER_AREA)
    norm    = resized.astype('float32') / 255.0
    return norm.reshape(1, 28, 28, 1)


# ──────────────────────────────────────────────────────────────
#  GestureRecognizer  (singleton)
# ──────────────────────────────────────────────────────────────
class GestureRecognizer:
    _instance = None
    _model    = None

    def __new__(cls, *args, **kwargs):
        if not cls._instance:
            cls._instance = super().__new__(cls)
        return cls._instance

    def __init__(self, model_path=None):
        if hasattr(self, 'initialized'):
            return

        # ── MediaPipe HandLandmarker ───────────────────────────
        self.mp_available = False
        self._hand_landmarker: HandLandmarker | None = None

        _task_path = os.path.join(settings.BASE_DIR, 'hand_landmarker.task')

        if mp_available:
            if not os.path.exists(_task_path):
                print(f"[utils] hand_landmarker.task not found at: {_task_path}")
                print("[utils]   Downloading from Google storage...")
                try:
                    import urllib.request
                    urllib.request.urlretrieve(
                        'https://storage.googleapis.com/mediapipe-models/'
                        'hand_landmarker/hand_landmarker/float16/latest/hand_landmarker.task',
                        _task_path
                    )
                    print("[utils]   Downloaded hand_landmarker.task")
                except Exception as dl_err:
                    print(f"[utils]   Download failed: {dl_err}")

            if os.path.exists(_task_path):
                try:
                    options = HandLandmarkerOptions(
                        base_options=BaseOptions(model_asset_path=_task_path),
                        running_mode=VisionRunningMode.IMAGE,
                        num_hands=1,
                        min_hand_detection_confidence=0.5,
                        min_hand_presence_confidence=0.5,
                        min_tracking_confidence=0.5,
                    )
                    self._hand_landmarker = HandLandmarker.create_from_options(options)
                    self.mp_available = True
                    print("[utils] HandLandmarker (Tasks API) initialized.")
                except Exception as e:
                    print(f"[utils] HandLandmarker init error: {e}")
            else:
                print("[utils] hand_landmarker.task missing — MediaPipe disabled.")

        # ── TF model ──────────────────────────────────────────
        self.model_path = model_path or os.path.join(settings.BASE_DIR, 'model.h5')
        self._last_model_time = 0.0
        self._load_model()
        
        # ── Sequential Buffer ─────────────────────────────────
        self.sequence = []
        self.sequence_len = 30  # Sliding window of 30 frames to match training
        self.predictions = []
        
        self.initialized = True

    # ── Internal helpers ─────────────────────────────────────
    def refresh_model(self):
        """Force a reload of the model from disk (e.g. after training)."""
        print("[utils] Reloading model...")
        self._model = None
        self._load_model()

    def _load_model(self):
        if not tf or not os.path.exists(self.model_path):
            return

        # Check if file has changed
        try:
            mtime = os.path.getmtime(self.model_path)
            if self._model is not None and mtime <= self._last_model_time:
                return # Already up to date
                
            print(f"[utils] Loading model from {self.model_path}...")
            self._model = tf.keras.models.load_model(self.model_path)
            self._last_model_time = mtime
            out_dim = self._model.output_shape[-1]
            print(f"[utils] TF model loaded  - {out_dim} output classes")
        except Exception as e:
            print(f"[utils] Model load error: {e}")

    def _get_hand_crop(self, image_bgr, landmarks, padding=0.20):
        """
        Crop the hand bounding box (with padding) from the image.
        `landmarks` is a list of NormalizedLandmark objects.
        Returns the cropped BGR region, or None on failure.
        """
        h, w = image_bgr.shape[:2]
        xs = [lm.x for lm in landmarks]
        ys = [lm.y for lm in landmarks]
        x_min = max(0, int((min(xs) - padding) * w))
        y_min = max(0, int((min(ys) - padding) * h))
        x_max = min(w, int((max(xs) + padding) * w))
        y_max = min(h, int((max(ys) + padding) * h))
        if x_max <= x_min or y_max <= y_min:
            return None
        return image_bgr[y_min:y_max, x_min:x_max]

    def text_to_speech(self, text):
        if not gTTS or not text or text in ["Waiting for Sign...", "No Hand Detected"]:
            return ""
        try:
            tts = gTTS(text=text, lang='en')
            fp  = BytesIO()
            tts.write_to_fp(fp)
            fp.seek(0)
            return base64.b64encode(fp.read()).decode('utf-8')
        except Exception as e:
            print(f"[utils] TTS error: {e}")
            return ""

    def _get_heuristic_gesture(self, landmarks):
        """
        Detect numbers 0-5 based on finger extension landmarks.
        Very robust for static counting.
        """
        # Landmarks: 4=ThumbTip, 8=IndexTip, 12=MiddleTip, 16=RingTip, 20=PinkyTip
        # Comparison with their respective MCP (base) joints: 2, 6, 10, 14, 18
        
        # Thumb: check if x coord is further than base (assuming right hand)
        thumb_extended = landmarks[4].x < landmarks[3].x if landmarks[4].x < landmarks[17].x else landmarks[4].x > landmarks[3].x
        
        # Other fingers: check if Tip y is significantly above (less than) Pip y
        fingers = []
        # Index (8 vs 6), Middle (12 vs 10), Ring (16 vs 14), Pinky (20 vs 18)
        for tip, pip in [(8, 6), (12, 10), (16, 14), (20, 18)]:
            fingers.append(landmarks[tip].y < landmarks[pip].y)
            
        count = sum(fingers)
        if thumb_extended: count += 1
        
        if count == 0: return "0", 0.95
        if count == 1: return "1", 0.95
        if count == 2: 
            # Differentiate 2 from V/Peace (middle finger extension)
            return "2", 0.95
        if count == 3: return "3", 0.95
        if count == 4: return "4", 0.95
        if count == 5: return "5", 1.0
        
        return None, 0.0

    # ── Main prediction entry-point ───────────────────────────
    def predict(self, image_np, mode='fluid'):
        """
        Args:
            image_np: BGR numpy array (from OpenCV / decoded upload)
            mode: 'alphabet' or 'fluid'
        Returns:
            (label: str, confidence: float, audio_base64: str, annotated_image_base64: str | None)
        """
        annotated_b64 = None
        label         = "Waiting for Sign..."
        confidence    = 0.0

        # ── 1. No MediaPipe → fallback ─────────────────────────
        if not self.mp_available or self._hand_landmarker is None:
            label = "System Error: MediaPipe unavailable"
            return label, 0.0, self.text_to_speech("System Error"), None

        # ── 2. Run HandLandmarker (Tasks API) ──────────────────
        try:
            rgb_frame = cv2.cvtColor(image_np, cv2.COLOR_BGR2RGB)
            mp_image  = MP_IMAGE(image_format=MP_IMAGE_FORMAT.SRGB, data=rgb_frame)
            result    = self._hand_landmarker.detect(mp_image)
        except Exception as e:
            print(f"[utils] MediaPipe detect error: {e}")
            return "Detection Error", 0.0, "", None

        # ── 3. Draw landmarks on a copy ────────────────────────
        annotated = image_np.copy()
        hand_landmarks = None

        if result.hand_landmarks:
            hand_landmarks = result.hand_landmarks[0]   # first hand
            _draw_landmarks(annotated, hand_landmarks)
            _, buf = cv2.imencode('.jpg', annotated)
            annotated_b64 = base64.b64encode(buf).decode('utf-8')

        # ── 4. No hand detected ────────────────────────────────
        if hand_landmarks is None:
            self.sequence = [] # Reset buffer
            label = "No Hand Detected"
            return label, 0.0, "", annotated_b64

        # ── 5. Hybrid Prediction ───────────────────────────────
        
        # A) Heuristic for Numbers (1-5) - Only in 'fluid' mode
        h_label, h_conf = (None, 0)
        if mode == 'fluid':
            h_label, h_conf = self._get_heuristic_gesture(hand_landmarks)
            
        if h_label and h_conf > 0.8:
            label = h_label
            confidence = h_conf
        
        # B) CNN/LSTM Prediction
        elif self._model:
            try:
                # For words, we extract a full feature vector if possible
                # But for this implementation, we use the Hand Crop + CNN approach
                # or the sequential LSTM if X shape matches.
                
                crop = self._get_hand_crop(image_np, hand_landmarks, padding=0.25)
                if crop is not None and crop.size > 0:
                    x_input = preprocess_for_cnn(crop)
                    
                    # If model is LSTM and expects sequence
                    if len(self._model.input_shape) == 3 and self._model.input_shape[1] == self.sequence_len:
                        # Extract landmarks as simplified keypoints (63 values)
                        # and pad to expected dimension (usually 1662 for holistic, but we adapt)
                        lm_array = np.array([[lm.x, lm.y, lm.z] for lm in hand_landmarks]).flatten()
                        # Right Hand slot in the 1662 vector starts at 1599
                        feat = np.zeros(1662)
                        feat[1599:1662] = lm_array
                        
                        self.sequence.append(feat)
                        self.sequence = self.sequence[-self.sequence_len:]
                        
                        # Pad sequence if it's not full yet so we can predict immediately
                        predict_input = self.sequence
                        if len(predict_input) < self.sequence_len:
                            # Prepend the first frame to pad
                            padding = [predict_input[0]] * (self.sequence_len - len(predict_input))
                            predict_input = padding + predict_input
                        
                        res = self._model.predict(np.expand_dims(predict_input, axis=0), verbose=0)[0]
                        idx = np.argmax(res)
                        confidence = float(res[idx])
                        if confidence > 0.4: # Lowered from 0.7
                            label = ACTIONS[idx]
                            # print(f"[DEBUG] Predict: {label} ({confidence:.2f})")
                    else:
                        # Standard CNN
                        preds = self._model.predict(x_input, verbose=0)
                        idx   = int(np.argmax(preds[0]))
                        confidence = float(preds[0][idx])
                        if confidence > 0.65:
                            # Map old MNIST indices or new ACTION indices
                            if len(ACTIONS) > idx:
                                label = ACTIONS[idx]
                            else:
                                label = chr(65 + idx) # Fallback to Alpha
            except Exception as e:
                print(f"[utils] Prediction error: {e}")
                label = "Uncertain"
        
        # ── 6. Mode filter (Strictness) ────────────────────────
        if mode == 'alphabet':
            # Strictly show ONLY letters (A-Z) in alphabet mode
            is_letter = isinstance(label, str) and len(label) == 1 and label.isupper()
            if not is_letter:
                label = "Waiting for Alphabet..."
                confidence = 0.0

        # ── 7. TTS ────────────────────────────────────────────
        audio = self.text_to_speech(label)
        return label, confidence, audio, annotated_b64


# Global singleton
recognizer = GestureRecognizer()
