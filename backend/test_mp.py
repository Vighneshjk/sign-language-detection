try:
    import mediapipe as mp
    print(f"Mediapipe imported: {mp}")
    print(f"Solutions: {mp.solutions}")
    print(f"Holistic: {mp.solutions.holistic}")
except Exception as e:
    print(f"Error: {e}")
