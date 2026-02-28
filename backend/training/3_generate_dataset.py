"""
ISL Synthetic Dataset Generator
================================
Generates realistic synthetic keypoint data for 20 Indian Sign Language actions.
Each sign is modeled using anatomically-inspired hand landmark positions.

Data shape per frame: 1662 values
  - Pose:       33 landmarks × 4 values  = 132
  - Face:      468 landmarks × 3 values  = 1404
  - Left Hand:  21 landmarks × 3 values  =  63
  - Right Hand: 21 landmarks × 3 values  =  63
  Total = 1662

Run this from the 'training' directory:
    cd "d:\\sign language detection\\backend\\training"
    python 3_generate_dataset.py
"""

import numpy as np
import os
import random

# ─────────────────────────────────────────────
#  CONFIGURATION
# ─────────────────────────────────────────────
DATA_PATH      = os.path.join('MP_Data')
NO_SEQUENCES   = 40    # videos per action
SEQUENCE_LEN   = 30    # frames per video
NOISE_LEVEL    = 0.015 # small noise to add variation

# 32 ISL actions (alphabet letters + numbers + common words)
ACTIONS = np.array([
    # Numbers
    '0', '1', '2', '3', '4', '5', '6', '7', '8', '9',
    # Common words
    'hello', 'thanks', 'iloveyou', 'imissyou', 'yes', 'no',
    'help', 'please', 'sorry', 'good', 'bad',
    'namaste', 'water', 'food', 'stop', 'come', 'bye', 'friend', 'happy',
    # Alphabet letters (visually distinct set)
    'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'L', 'V', 'O', 'Y',
])

print(f"[INFO] Generating dataset for {len(ACTIONS)} actions...")
print(f"[INFO] {NO_SEQUENCES} sequences × {SEQUENCE_LEN} frames each")
print(f"[INFO] Total frames: {len(ACTIONS) * NO_SEQUENCES * SEQUENCE_LEN:,}")


# ─────────────────────────────────────────────
#  KEYPOINT ANATOMY HELPERS
# ─────────────────────────────────────────────

def make_face_keypoints():
    """Generate a neutral face centered around (0.5, 0.4, 0)."""
    face = np.zeros(468 * 3)
    for i in range(468):
        x = 0.5 + random.gauss(0, 0.08)
        y = 0.4 + random.gauss(0, 0.10)
        z = random.gauss(0, 0.02)
        face[i * 3]     = np.clip(x, 0.1, 0.9)
        face[i * 3 + 1] = np.clip(y, 0.1, 0.9)
        face[i * 3 + 2] = z
    return face


def make_pose_keypoints(arms_raised=False, right_arm_up=False, left_arm_up=False):
    """Generate a basic body pose skeleton with 33 landmarks (x, y, z, visibility)."""
    pose = np.zeros(33 * 4)
    # Landmark layout (simplified):
    # 0=nose, 11=left_shoulder, 12=right_shoulder
    # 13=left_elbow, 14=right_elbow
    # 15=left_wrist, 16=right_wrist
    base_landmarks = {
        0:  (0.5,  0.18, 0),    # nose
        1:  (0.53, 0.17, 0),    # left_eye_inner
        2:  (0.55, 0.17, 0),    # left_eye
        3:  (0.57, 0.17, 0),    # left_eye_outer
        4:  (0.47, 0.17, 0),    # right_eye_inner
        5:  (0.45, 0.17, 0),    # right_eye
        6:  (0.43, 0.17, 0),    # right_eye_outer
        7:  (0.57, 0.22, 0),    # left_ear
        8:  (0.43, 0.22, 0),    # right_ear
        9:  (0.53, 0.24, 0),    # mouth_left
        10: (0.47, 0.24, 0),    # mouth_right
        11: (0.62, 0.35, 0),    # left_shoulder
        12: (0.38, 0.35, 0),    # right_shoulder
        13: (0.68, 0.50, 0.05), # left_elbow
        14: (0.32, 0.50, 0.05), # right_elbow
        15: (0.70, 0.65, 0.10), # left_wrist
        16: (0.30, 0.65, 0.10), # right_wrist
        17: (0.72, 0.68, 0.10), # left_pinky
        18: (0.28, 0.68, 0.10), # right_pinky
        19: (0.71, 0.67, 0.10), # left_index
        20: (0.29, 0.67, 0.10), # right_index
        21: (0.70, 0.66, 0.10), # left_thumb
        22: (0.30, 0.66, 0.10), # right_thumb
        23: (0.58, 0.70, 0),    # left_hip
        24: (0.42, 0.70, 0),    # right_hip
        25: (0.60, 0.85, 0),    # left_knee
        26: (0.40, 0.85, 0),    # right_knee
        27: (0.61, 0.97, 0),    # left_ankle
        28: (0.39, 0.97, 0),    # right_ankle
        29: (0.625, 0.98, 0),   # left_heel
        30: (0.375, 0.98, 0),   # right_heel
        31: (0.63, 0.99, 0),    # left_foot_index
        32: (0.37, 0.99, 0),    # right_foot_index
    }

    if right_arm_up:
        # Right arm raised (wrist near shoulder height)
        base_landmarks[14] = (0.32, 0.30, 0.05)  # right_elbow
        base_landmarks[16] = (0.30, 0.20, 0.10)  # right_wrist
        base_landmarks[18] = (0.28, 0.18, 0.10)
        base_landmarks[20] = (0.29, 0.17, 0.10)
        base_landmarks[22] = (0.30, 0.16, 0.10)

    if left_arm_up:
        base_landmarks[13] = (0.68, 0.30, 0.05)
        base_landmarks[15] = (0.70, 0.20, 0.10)
        base_landmarks[17] = (0.72, 0.18, 0.10)
        base_landmarks[19] = (0.71, 0.17, 0.10)
        base_landmarks[21] = (0.70, 0.16, 0.10)

    for i in range(33):
        if i in base_landmarks:
            x, y, z = base_landmarks[i]
        else:
            x, y, z = 0.5, 0.5, 0.0
        noise = NOISE_LEVEL
        pose[i * 4]     = np.clip(x + random.gauss(0, noise), 0, 1)
        pose[i * 4 + 1] = np.clip(y + random.gauss(0, noise), 0, 1)
        pose[i * 4 + 2] = z + random.gauss(0, noise * 0.5)
        pose[i * 4 + 3] = 1.0  # visibility

    return pose


def make_hand_keypoints(cx=0.5, cy=0.5, cz=0.0,
                        finger_states=None,
                        curl=0.0,
                        spread=0.1):
    """
    Generate 21 hand landmark positions.
    finger_states: list of 5 floats [0..1] for thumb/index/middle/ring/pinky extension
                   0 = fully curled, 1 = fully extended
    """
    if finger_states is None:
        finger_states = [1.0, 1.0, 1.0, 1.0, 1.0]  # all extended

    # Finger tip offsets relative to wrist (normalized, before applying cx/cy)
    finger_tip_offsets = [
        (-0.08, -0.12),  # thumb tip
        (-0.02, -0.18),  # index tip
        ( 0.02, -0.19),  # middle tip
        ( 0.06, -0.17),  # ring tip
        ( 0.10, -0.14),  # pinky tip
    ]
    # MCP (knuckle) base positions
    mcp_offsets = [
        (-0.06, -0.05),  # thumb MCP
        (-0.03, -0.06),  # index MCP
        ( 0.01, -0.07),  # middle MCP
        ( 0.05, -0.06),  # ring MCP
        ( 0.09, -0.04),  # pinky MCP
    ]

    landmarks = np.zeros(21 * 3)

    # Wrist (landmark 0)
    landmarks[0] = cx + random.gauss(0, NOISE_LEVEL)
    landmarks[1] = cy + random.gauss(0, NOISE_LEVEL)
    landmarks[2] = cz + random.gauss(0, NOISE_LEVEL * 0.5)

    # Build each finger's 4 joints
    finger_landmark_map = [
        [1, 2, 3, 4],        # Thumb: CMC, MCP, IP, TIP
        [5, 6, 7, 8],        # Index
        [9, 10, 11, 12],     # Middle
        [13, 14, 15, 16],    # Ring
        [17, 18, 19, 20],    # Pinky
    ]

    for f_idx, (f_landmarks, state) in enumerate(zip(finger_landmark_map, finger_states)):
        tip_dx, tip_dy   = finger_tip_offsets[f_idx]
        mcp_dx, mcp_dy   = mcp_offsets[f_idx]

        # When curled, tip moves toward palm
        curl_factor = 1.0 - state  # 0 = extended, 1 = fully curled
        actual_tip_dy = tip_dy * state + mcp_dy * curl_factor * 0.5
        actual_tip_dx = tip_dx

        for j_idx, lm_id in enumerate(f_landmarks):
            t = (j_idx + 1) / 4.0  # 0.25, 0.5, 0.75, 1.0 from MCP to tip
            dx = mcp_dx + (actual_tip_dx - mcp_dx) * t
            dy = mcp_dy + (actual_tip_dy - mcp_dy) * t
            landmarks[lm_id * 3]     = np.clip(cx + dx + random.gauss(0, NOISE_LEVEL), 0, 1)
            landmarks[lm_id * 3 + 1] = np.clip(cy + dy + random.gauss(0, NOISE_LEVEL), 0, 1)
            landmarks[lm_id * 3 + 2] = cz + random.gauss(0, NOISE_LEVEL * 0.5)

    return landmarks


# ─────────────────────────────────────────────
#  SIGN DEFINITIONS
#  Returns (pose_kwargs, left_hand_kwargs, right_hand_kwargs)
#  at t=0 and t=1 for temporal interpolation.
# ─────────────────────────────────────────────

def sign_config(action, t=0.0):
    """
    Return parameters for generating one frame of a sign at time t ∈ [0,1].
    Simulates the motion arc of each sign.
    """
    # Default: neutral right hand in front of body
    pose_kw = {}
    lh_kw   = dict(cx=0.0, cy=0.0, finger_states=[0]*5)  # left hand absent
    rh_kw   = dict(cx=0.50, cy=0.45, cz=-0.02)

    if action == 'hello':
        # Wave: right hand raised, all fingers open, hand moves side-to-side
        x = 0.38 + 0.14 * np.sin(t * 2 * np.pi)
        pose_kw = dict(right_arm_up=True)
        rh_kw = dict(cx=x, cy=0.25, cz=-0.05, finger_states=[1,1,1,1,1])
        lh_kw = dict(cx=0.0, cy=0.0, finger_states=[0]*5)

    elif action == 'thanks':
        # Flat hand, moves from chin forward
        y = 0.30 - 0.08 * t
        rh_kw = dict(cx=0.50, cy=y, cz=-0.05 - 0.05*t, finger_states=[1,1,1,1,1])
        pose_kw = dict(right_arm_up=True)

    elif action == 'iloveyou':
        # ILY sign: thumb, index, pinky extended
        rh_kw = dict(cx=0.50, cy=0.35, cz=-0.05, finger_states=[1,1,0,0,1])
        pose_kw = dict(right_arm_up=True)

    elif action == 'imissyou':
        # Hand starts near face and moves to chest
        y = 0.22 + 0.25 * t
        rh_kw = dict(cx=0.55, cy=y, cz=-0.04, finger_states=[0.8, 0.8, 0.8, 0.8, 0.8])
        pose_kw = dict(right_arm_up=True)

    elif action == 'yes':
        # Fist nod: closed fist moves up-down
        y = 0.40 + 0.06 * np.sin(t * 2 * np.pi)
        rh_kw = dict(cx=0.50, cy=y, cz=-0.02, finger_states=[0.2,0,0,0,0])
        pose_kw = dict(right_arm_up=True)

    elif action == 'no':
        # Index finger wag side to side
        x = 0.50 + 0.10 * np.sin(t * 2 * np.pi)
        rh_kw = dict(cx=x, cy=0.35, cz=-0.03, finger_states=[0,1,0,0,0])
        pose_kw = dict(right_arm_up=True)

    elif action == 'help':
        # Thumb-up on flat palm, lifts upward
        y = 0.55 - 0.15 * t
        rh_kw = dict(cx=0.50, cy=y, cz=-0.02, finger_states=[1,0,0,0,0])
        lh_kw = dict(cx=0.50, cy=y + 0.05, cz=-0.01, finger_states=[1,1,1,1,1])

    elif action == 'please':
        # Flat hand rubs chest in circles
        angle = t * 2 * np.pi
        x = 0.50 + 0.04 * np.cos(angle)
        y = 0.42 + 0.03 * np.sin(angle)
        rh_kw = dict(cx=x, cy=y, cz=-0.02, finger_states=[1,1,1,1,1])

    elif action == 'sorry':
        # Fist on chest, circular motion
        angle = t * 2 * np.pi
        x = 0.50 + 0.03 * np.cos(angle)
        y = 0.40 + 0.03 * np.sin(angle)
        rh_kw = dict(cx=x, cy=y, cz=-0.01, finger_states=[0,0,0,0,0])

    elif action == 'good':
        # Thumbs up
        rh_kw = dict(cx=0.50, cy=0.40, cz=-0.03, finger_states=[1,0,0,0,0])
        pose_kw = dict(right_arm_up=True)

    elif action == 'bad':
        # Thumbs down
        rh_kw = dict(cx=0.50, cy=0.55, cz=-0.03, finger_states=[1,0,0,0,0])

    elif action == 'namaste':
        # Both hands pressed together, center chest
        lh_kw = dict(cx=0.47, cy=0.42, cz=-0.02, finger_states=[1,1,1,1,1])
        rh_kw = dict(cx=0.53, cy=0.42, cz=-0.02, finger_states=[1,1,1,1,1])

    elif action == 'water':
        # W handshape: middle three fingers extended near mouth
        rh_kw = dict(cx=0.52, cy=0.28, cz=-0.04, finger_states=[0,1,1,1,0])
        pose_kw = dict(right_arm_up=True)

    elif action == 'food':
        # Fingertips touching, moves to mouth
        y = 0.30 + 0.04 * np.sin(t * np.pi)
        rh_kw = dict(cx=0.50, cy=y, cz=-0.04, finger_states=[0.5,0.5,0.5,0.5,0.5])
        pose_kw = dict(right_arm_up=True)

    elif action == 'stop':
        # Flat palm facing forward, stationary
        rh_kw = dict(cx=0.50, cy=0.38, cz=-0.06, finger_states=[1,1,1,1,1])
        pose_kw = dict(right_arm_up=True)

    elif action == 'come':
        # Index finger beckoning
        curl = 0.2 + 0.6 * np.sin(t * np.pi)  # curls then extends
        rh_kw = dict(cx=0.50, cy=0.38, cz=-0.04, finger_states=[0, curl, 0, 0, 0])
        pose_kw = dict(right_arm_up=True)

    elif action == 'bye':
        # Wave: right hand moves side-to-side, similar to hello but faster
        x = 0.40 + 0.12 * np.sin(t * 4 * np.pi)
        rh_kw = dict(cx=x, cy=0.30, cz=-0.04, finger_states=[1,1,1,1,1])
        pose_kw = dict(right_arm_up=True)

    elif action == 'friend':
        # Two hands near each other, fingers hooked (simplified)
        lh_kw = dict(cx=0.45, cy=0.45, cz=-0.02, finger_states=[0.1, 1, 0, 0, 0])
        rh_kw = dict(cx=0.55, cy=0.45, cz=-0.03, finger_states=[0.1, 1, 0, 0, 0])

    elif action == 'happy':
        # Hands move upward in circular motion on chest
        y = 0.50 - 0.15 * t
        rh_kw = dict(cx=0.55, cy=y, cz=-0.02, finger_states=[1,1,1,1,1])
        lh_kw = dict(cx=0.45, cy=y, cz=-0.02, finger_states=[1,1,1,1,1])


    # ─────── NUMBERS ───────
    elif action == '0':
        # Closed fist (O shape)
        rh_kw = dict(cx=0.50, cy=0.40, cz=-0.03, finger_states=[0.1]*5)
    elif action == '1':
        # Index up
        rh_kw = dict(cx=0.50, cy=0.38, cz=-0.04, finger_states=[0,1,0,0,0])
    elif action == '2':
        # Index, middle up
        rh_kw = dict(cx=0.50, cy=0.38, cz=-0.04, finger_states=[0,1,1,0,0])
    elif action == '3':
        # Thumb, index, middle up
        rh_kw = dict(cx=0.50, cy=0.38, cz=-0.04, finger_states=[1,1,1,0,0])
    elif action == '4':
        # Four fingers up
        rh_kw = dict(cx=0.50, cy=0.38, cz=-0.04, finger_states=[0,1,1,1,1])
    elif action == '5':
        # All fingers up
        rh_kw = dict(cx=0.50, cy=0.38, cz=-0.04, finger_states=[1,1,1,1,1])
    elif action == '6':
        # Thumb and pinky touch index/middle/ring up (standard ASL/ISL 6)
        # Simplified: just showing index/middle/ring
        rh_kw = dict(cx=0.50, cy=0.38, cz=-0.04, finger_states=[0,1,1,1,0])
    elif action == '7':
        # Thumb and ring touch
        rh_kw = dict(cx=0.50, cy=0.38, cz=-0.04, finger_states=[0,1,1,0,1])
    elif action == '8':
        # Thumb and middle touch
        rh_kw = dict(cx=0.50, cy=0.38, cz=-0.04, finger_states=[0,1,0,1,1])
    elif action == '9':
        # Thumb and index touch
        rh_kw = dict(cx=0.50, cy=0.38, cz=-0.04, finger_states=[0,0,1,1,1])

    elif action == 'E':
        # Claws/Curled (E shape)
        rh_kw = dict(cx=0.50, cy=0.40, cz=-0.03, finger_states=[0.2,0.2,0.2,0.2,0.2])

    elif action == 'A':
        # Closed fist
        rh_kw = dict(cx=0.50, cy=0.40, cz=-0.03, finger_states=[0.1, 0, 0, 0, 0])
        pose_kw = dict(right_arm_up=True)
    
    elif action == 'B':
        # Flat palm
        rh_kw = dict(cx=0.50, cy=0.35, cz=-0.04, finger_states=[1, 1, 1, 1, 1])
        pose_kw = dict(right_arm_up=True)

    elif action == 'C':
        # C shape
        rh_kw = dict(cx=0.50, cy=0.40, cz=-0.03, finger_states=[0.5, 0.5, 0.5, 0.5, 0.5])

    elif action == 'D':
        # Index up
        rh_kw = dict(cx=0.50, cy=0.35, cz=-0.04, finger_states=[0, 1, 0, 0, 0])

    elif action == 'I':
        # Pinky up
        rh_kw = dict(cx=0.50, cy=0.35, cz=-0.04, finger_states=[0, 0, 0, 0, 1])

    elif action == 'F':
        # OK-like sign (simplified)
        rh_kw = dict(cx=0.50, cy=0.40, cz=-0.03, finger_states=[0.1, 0.1, 1, 1, 1])

    elif action == 'G':
        # Pointing sideways
        rh_kw = dict(cx=0.55, cy=0.40, cz=-0.03, finger_states=[0, 1, 0, 0, 0])

    elif action == 'H':
        # Two fingers sideways
        rh_kw = dict(cx=0.55, cy=0.40, cz=-0.03, finger_states=[0, 1, 1, 0, 0])

    elif action == 'L':
        # Index up, thumb out (L-shape)
        rh_kw = dict(cx=0.50, cy=0.35, cz=-0.04, finger_states=[1, 1, 0, 0, 0])

    elif action == 'V':
        # Index and middle up (peace sign)
        rh_kw = dict(cx=0.50, cy=0.35, cz=-0.04, finger_states=[0, 1, 1, 0, 0])

    elif action == 'O':
        # All digits curved in a circle
        rh_kw = dict(cx=0.50, cy=0.40, cz=-0.03, finger_states=[0.3, 0.3, 0.3, 0.3, 0.3])

    elif action == 'Y':
        # Thumb and pinky up
        rh_kw = dict(cx=0.50, cy=0.35, cz=-0.04, finger_states=[1, 0, 0, 0, 1])

    return pose_kw, lh_kw, rh_kw


def generate_frame(action, t=0.0):
    """Generate a full 1662-length keypoint array for one frame."""
    pose_kw, lh_kw, rh_kw = sign_config(action, t)

    pose = make_pose_keypoints(**pose_kw)
    face = make_face_keypoints()

    # Left hand: if cx==0 and cy==0, treat as absent (no detection)
    if lh_kw.get('cx', 0) == 0.0 and lh_kw.get('cy', 0) == 0.0:
        lh = np.zeros(21 * 3)
    else:
        lh = make_hand_keypoints(**lh_kw)

    rh = make_hand_keypoints(**rh_kw)

    return np.concatenate([pose, face, lh, rh])


# ─────────────────────────────────────────────
#  GENERATE & SAVE ALL DATA
# ─────────────────────────────────────────────

for action in ACTIONS:
    for seq in range(NO_SEQUENCES):
        dir_path = os.path.join(DATA_PATH, action, str(seq))
        os.makedirs(dir_path, exist_ok=True)

        # Random tiny baseline drift per sequence for variety
        cx_drift = random.gauss(0, 0.02)
        cy_drift = random.gauss(0, 0.02)

        for frame_num in range(SEQUENCE_LEN):
            t = frame_num / (SEQUENCE_LEN - 1)
            keypoints = generate_frame(action, t)

            # Add per-sequence drift to right-hand x/y coords in the keypoints
            # Right hand starts at offset: 132 (pose) + 1404 (face) + 63 (lh) = 1599
            rh_start = 132 + 1404 + 63
            # Slightly perturb x/y of each right-hand landmark
            for lm_i in range(21):
                keypoints[rh_start + lm_i * 3]     += cx_drift
                keypoints[rh_start + lm_i * 3 + 1] += cy_drift

            npy_path = os.path.join(dir_path, str(frame_num))
            np.save(npy_path, keypoints)

        if seq % 10 == 0:
            print(f"  [{action:12s}] Sequence {seq + 1:02d}/{NO_SEQUENCES} done")

print("\n✅  Dataset generation complete!")
print(f"    Saved to: {os.path.abspath(DATA_PATH)}")
print(f"    Actions:  {list(ACTIONS)}")
print(f"\nNext step → run:  python 2_train_model.py")
