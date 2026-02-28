import numpy as np
print(f"Numpy version: {np.__version__}")

# Monkeypatch for numpy 2.0 compatibility with legacy libs
try:
    if not hasattr(np, 'object'):
        np.object = object
    if not hasattr(np, 'bool'):
        np.bool = bool
    if not hasattr(np, 'int'):
        np.int = int
    print("Monkeypatched numpy")
except Exception as e:
    print(f"Patch failed: {e}")

try:
    import mediapipe as mp
    print(f"Mediapipe: {mp}")
    print(f"Solutions: {mp.solutions}")
    print("Success!")
except Exception as e:
    print(f"Error: {e}")
