import mediapipe
print(f"Dir: {dir(mediapipe)}")
try:
    from mediapipe import solutions
    print(f"Solutions via from: {solutions}")
except Exception as e:
    print(f"Error importing solutions: {e}")
