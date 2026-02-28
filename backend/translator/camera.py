
import threading
import time
import cv2
import numpy as np

class CameraManager:
    """Singleton camera manager using cv2.VideoCapture."""

    _instance = None
    _lock = threading.Lock()

    @classmethod
    def get_instance(cls):
        if cls._instance is None:
            with cls._lock:
                if cls._instance is None:
                    cls._instance = cls()
        return cls._instance

    def __init__(self):
        self._cap: cv2.VideoCapture | None = None
        self._frame: np.ndarray | None = None
        self._running = False
        self._thread: threading.Thread | None = None
        self._frame_lock = threading.Lock()
        self._camera_index = 0
        self._error: str | None = None

        self._prediction_lock = threading.Lock()
        self._latest_label: str = "Waiting..."
        self._latest_confidence: float = 0.0
        self._latest_annotated: np.ndarray | None = None
        self._start_event = threading.Event() # For syncing start feedback
        self._last_access_time = 0.0
        self.TIMEOUT_SECONDS = 15.0 # Stop if no get_frame/set_prediction for 15s
        self._mode = 'fluid'

    def start(self, camera_index: int = 0, mode: str = 'fluid') -> bool:
        """Flags the manager to start. Actual hardware init happens in the thread."""
        with self._lock:
            # Always update mode even if running
            self._mode = mode
            
            if self._running:
                return True
            self._camera_index = camera_index
            self._error = None
            self._running = True
            self._last_access_time = time.time()
            self._start_event.clear()
            
            # Start thread immediately - it will handle cap.open()
            self._thread = threading.Thread(target=self._capture_loop, daemon=True, name="CameraCapture")
            self._thread.start()
            
            # Wait up to 5 seconds for the hardware to initialize
            success = self._start_event.wait(timeout=5.0)
            if not success:
                self.stop()
                if not self._error:
                    self._error = "Hardware timeout: Camera failed to initialize within 5 seconds."
                return False
            return self._running

    def stop(self):
        """Stop capture thread and release camera."""
        with self._lock:
            self._running = False
        if self._thread:
            # Don't join forever, the hardware might be frozen
            self._thread.join(timeout=1)
            self._thread = None
        
        # Force release if thread didn't clean up
        if self._cap:
            try:
                self._cap.release()
            except:
                pass
            self._cap = None
        
        with self._frame_lock:
            self._frame = None

    def is_running(self) -> bool:
        return self._running

    def get_error(self) -> str | None:
        return self._error

    def get_frame(self) -> np.ndarray | None:
        self._last_access_time = time.time()
        with self._frame_lock:
            return self._frame.copy() if self._frame is not None else None

    def set_latest_prediction(self, label: str, confidence: float, annotated: np.ndarray | None):
        self._last_access_time = time.time()
        with self._prediction_lock:
            self._latest_label = label
            self._latest_confidence = confidence
            self._latest_annotated = annotated.copy() if annotated is not None else None

    def get_latest_prediction(self):
        with self._prediction_lock:
            return self._latest_label, self._latest_confidence, self._latest_annotated

    def get_mode(self) -> str:
        return self._mode

    def set_mode(self, mode: str):
        self._mode = mode

    def _capture_loop(self):
        """Background thread that handles hardware lifecycle and frame polling."""
        # 1. Try different backends and indices sequentially.
        idx = self._camera_index
        indices = [idx, 0, 1, 2] if idx != 0 else [0, 1, 2]
        backends = [cv2.CAP_DSHOW, cv2.CAP_MSMF, None]
        cap = None
        
        print(f"[Camera] Thread started. Searching for hardware...")
        
        found = False
        for current_idx in indices:
            if found: break
            for backend in backends:
                if not self._running: break
                try:
                    name = "AUTO" if backend is None else ("DSHOW" if backend == cv2.CAP_DSHOW else "MSMF")
                    print(f"[Camera]   Trying Index {current_idx} with Backend {name}...")
                    
                    if backend is not None:
                        cap = cv2.VideoCapture(current_idx, backend)
                    else:
                        cap = cv2.VideoCapture(current_idx)
                        
                    if cap and cap.isOpened():
                        # Test if we can actually read a frame
                        ret, test_frame = cap.read()
                        if ret:
                            print(f"[Camera]   SUCCESS! Connected to Index {current_idx}")
                            cap.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
                            cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
                            cap.set(cv2.CAP_PROP_BUFFERSIZE, 1)
                            self._camera_index = current_idx
                            found = True
                            break 
                        else:
                            print(f"[Camera]   Opened but read failed.")
                            cap.release()
                    else:
                        if cap: cap.release()
                except Exception as e:
                    print(f"[Camera]   Failure: {e}")
                    if cap: cap.release()
                    cap = None

        if not cap or not cap.isOpened():
            self._error = f"Hardware failure: No working camera found. It may be in use by another app or disconnected."
            self._running = False
            self._start_event.set() # Signal that we finished (albeit with failure)
            print(f"[Camera] Error: {self._error}")
            return

        self._cap = cap
        print(f"[Camera] Successfully opened index {idx} using backend {cap.getBackendName() if hasattr(cap, 'getBackendName') else 'AUTO'}")
        self._start_event.set() # Signal success!

        while self._running:
            # Heartbeat check
            if time.time() - self._last_access_time > self.TIMEOUT_SECONDS:
                print(f"[Camera] Inactivity timeout ({self.TIMEOUT_SECONDS}s). Auto-stopping.")
                self._running = False
                break
            
            try:
                ret, frame = cap.read()
                if ret and frame is not None:
                    with self._frame_lock:
                        self._frame = frame
                else:
                    # Brief wait for recovery
                    time.sleep(0.1)
            except Exception as e:
                print(f"[Camera] Capture read error: {e}")
                break
        
        # Final cleanup
        if cap:
            cap.release()
        self._cap = None
        print("[Camera] Hardware source released.")

def encode_jpeg(frame: np.ndarray, quality: int = 80) -> bytes | None:
    ret, buf = cv2.imencode('.jpg', frame, [cv2.IMWRITE_JPEG_QUALITY, quality])
    return bytes(buf) if ret else None

def generate_placeholder_frame(message: str = "Camera not started") -> bytes:
    img = np.zeros((480, 640, 3), dtype=np.uint8)
    img[:] = (20, 20, 30)
    font = cv2.FONT_HERSHEY_SIMPLEX
    text_size = cv2.getTextSize(message, font, 0.7, 2)[0]
    x = (640 - text_size[0]) // 2
    y = (480 + text_size[1]) // 2
    cv2.putText(img, message, (x, y), font, 0.7, (80, 200, 240), 2, cv2.LINE_AA)
    cv2.rectangle(img, (10, 10), (630, 470), (40, 80, 120), 2)
    return encode_jpeg(img) or b''
