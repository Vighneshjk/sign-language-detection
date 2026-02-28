
import cv2
import sys

def test_cameras():
    print("Checking OpenCV version:", cv2.__version__)
    
    backends = [cv2.CAP_DSHOW, cv2.CAP_MSMF, None]
    backend_names = ["DSHOW", "MSMF", "AUTO"]
    
    found_any = False
    for i in range(3):
        print(f"\nChecking Index {i}:")
        for b_idx, backend in enumerate(backends):
            name = backend_names[b_idx]
            print(f"  Trying {name}...", end=" ", flush=True)
            try:
                if backend is not None:
                    cap = cv2.VideoCapture(i, backend)
                else:
                    cap = cv2.VideoCapture(i)
                
                if cap.isOpened():
                    ret, frame = cap.read()
                    if ret:
                        print(f"SUCCESS! Captured {frame.shape[1]}x{frame.shape[0]}")
                        found_any = True
                    else:
                        print("Opened but failed to read frame.")
                    cap.release()
                else:
                    print("Could not open.")
            except Exception as e:
                print(f"Error: {e}")
                
    if not found_any:
        print("\n!!! NO WORKING CAMERAS DETECTED !!!")
        print("Suggestions:")
        print("1. Ensure your webcam is plugged in.")
        print("2. Check if another app (Zoom, Teams, etc.) is using the camera.")
        print("3. Try installing: pip install opencv-python --upgrade")

if __name__ == "__main__":
    test_cameras()
