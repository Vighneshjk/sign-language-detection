from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, permissions, generics
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework_simplejwt.authentication import JWTAuthentication
from .serializers import TranslationHistorySerializer, FrameUploadSerializer
from .utils import recognizer
from .models import TranslationHistory
from .camera import CameraManager, encode_jpeg, generate_placeholder_frame
import numpy as np
import cv2
import base64
import time
from django.http import StreamingHttpResponse

class TranslateView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = (MultiPartParser, FormParser)

    def post(self, request, *args, **kwargs):
        serializer = FrameUploadSerializer(data=request.data)
        if serializer.is_valid():
            image_file = serializer.validated_data['image']
            
            # Convert uploaded file to numpy array
            file_bytes = np.asarray(bytearray(image_file.read()), dtype=np.uint8)
            image_np = cv2.imdecode(file_bytes, cv2.IMREAD_COLOR)
            
            if image_np is None:
                return Response({"error": "Invalid image data"}, status=status.HTTP_400_BAD_REQUEST)

            # Perform prediction
            mode = request.data.get('mode', 'fluid')
            label, confidence, audio_base64, annotated_image = recognizer.predict(image_np, mode=mode)

            # Only persist to DB when we have a real prediction
            if label:
                try:
                    TranslationHistory.objects.create(
                        user=request.user,
                        input_gesture_label=str(label),
                        translated_text=str(label),
                    )
                except Exception as db_err:
                    # Log but don't break the API response
                    print(f"[TranslateView] DB save error: {db_err}")

            return Response({
                "label": label or "",
                "confidence": float(confidence) if confidence is not None else 0.0,
                "audio": audio_base64,
                "annotated_image": annotated_image,
                "message": "Translation successful" if label else "No hand detected",
            }, status=status.HTTP_200_OK)
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class HistoryView(generics.ListAPIView):
    serializer_class = TranslationHistorySerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return TranslationHistory.objects.filter(user=self.request.user).order_by('-timestamp')

class AnalyticsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        history = TranslationHistory.objects.filter(user=request.user)
        total_translations = history.count()
        
        # Simple analytics: Count occurrences of each gesture
        from django.db.models import Count
        gesture_counts = history.values('input_gesture_label').annotate(count=Count('input_gesture_label')).order_by('-count')
        
        return Response({
            "total_translations": total_translations,
            "gesture_stats": gesture_counts
        })


# ──────────────────────────────────────────────────────────────────────────────
#  cv2 Server-Camera Endpoints
# ──────────────────────────────────────────────────────────────────────────────

class CameraControlView(APIView):
    """
    POST /api/translation/camera/start/   → opens cv2.VideoCapture
    POST /api/translation/camera/stop/    → releases it
    GET  /api/translation/camera/status/  → returns running state
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        cam = CameraManager.get_instance()
        return Response({
            "running": cam.is_running(),
            "error": cam.get_error(),
        })

    def post(self, request):
        action = request.data.get('action', 'start')
        cam = CameraManager.get_instance()

        if action == 'start':
            camera_index = int(request.data.get('camera_index', 0))
            mode = request.data.get('mode', 'fluid')
            ok = cam.start(camera_index=camera_index, mode=mode)
            if ok:
                return Response({"status": "started", "camera_index": camera_index, "mode": mode})
            else:
                return Response(
                    {"error": cam.get_error() or "Failed to open camera"},
                    status=status.HTTP_503_SERVICE_UNAVAILABLE
                )
        elif action == 'stop':
            cam.stop()
            return Response({"status": "stopped"})
        else:
            return Response({"error": "Unknown action"}, status=status.HTTP_400_BAD_REQUEST)


def _mjpeg_generator():
    """
    Generator that yields MJPEG frames from the CameraManager.
    Each frame is annotated with the latest prediction from the recognizer.
    Prediction runs every N frames to keep latency low.
    """
    cam = CameraManager.get_instance()
    frame_count = 0
    PREDICT_EVERY = 2   # run ML inference every 2 frames (~15 Hz at 30 fps)

    while True:
        frame = cam.get_frame()

        if frame is None:
            # Camera not started or no frame yet
            placeholder = generate_placeholder_frame("Server Camera Not Started")
            yield (b'--frame\r\nContent-Type: image/jpeg\r\n\r\n' + placeholder + b'\r\n')
            time.sleep(0.1)
            continue

        frame_count += 1

        # ── Run prediction every PREDICT_EVERY frames ─────────────
        if frame_count % PREDICT_EVERY == 0:
            try:
                label, confidence, _audio, annotated_b64 = recognizer.predict(frame.copy(), mode=cam.get_mode())
                # Decode annotated frame if returned
                if annotated_b64:
                    annotated_bytes = base64.b64decode(annotated_b64)
                    annotated_arr = np.frombuffer(annotated_bytes, dtype=np.uint8)
                    annotated_frame = cv2.imdecode(annotated_arr, cv2.IMREAD_COLOR)
                    cam.set_latest_prediction(label, confidence, annotated_frame)
                else:
                    cam.set_latest_prediction(label, confidence, None)
            except Exception as e:
                pass  # keep streaming even if prediction fails

        # ── Overlay latest prediction on frame ────────────────────
        label, confidence, annotated = cam.get_latest_prediction()
        display_frame = annotated if annotated is not None else frame.copy()

        # HUD overlay
        h, w = display_frame.shape[:2]
        # Semi-transparent banner at bottom
        overlay = display_frame.copy()
        cv2.rectangle(overlay, (0, h - 70), (w, h), (10, 10, 20), -1)
        cv2.addWeighted(overlay, 0.7, display_frame, 0.3, 0, display_frame)

        # Label text
        font = cv2.FONT_HERSHEY_SIMPLEX
        conf_pct = f"{confidence * 100:.0f}%"
        label_str = f"Sign: {label}   Conf: {conf_pct}"
        cv2.putText(display_frame, label_str, (12, h - 30),
                    font, 0.7, (80, 220, 255), 2, cv2.LINE_AA)

        # "LIVE" indicator
        cv2.circle(display_frame, (w - 30, 25), 8, (0, 50, 255), -1)
        cv2.putText(display_frame, "LIVE", (w - 60, 30),
                    font, 0.45, (255, 255, 255), 1, cv2.LINE_AA)

        jpeg = encode_jpeg(display_frame, quality=75)
        if jpeg:
            yield (b'--frame\r\nContent-Type: image/jpeg\r\n\r\n' + jpeg + b'\r\n')

        time.sleep(0.033)  # ~30 fps cap


class VideoStreamView(APIView):
    """
    GET /api/translation/stream/
    Returns a multipart/x-mixed-replace MJPEG stream.
    No auth required so the browser <img> tag can load it directly.
    (JWT auth is handled by the CameraControlView start/stop.)
    """
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def get(self, request):
        response = StreamingHttpResponse(
            _mjpeg_generator(),
            content_type='multipart/x-mixed-replace; boundary=frame'
        )
        response['Cache-Control'] = 'no-cache, no-store, must-revalidate'
        response['Pragma'] = 'no-cache'
        response['Expires'] = '0'
        response['Access-Control-Allow-Origin'] = '*'
        return response


class CameraLatestPredictionView(APIView):
    """
    GET /api/translation/camera/prediction/
    Returns the latest sign-language prediction from the server camera as JSON.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        cam = CameraManager.get_instance()
        if not cam.is_running():
            return Response(
                {"error": "Server camera is not running."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )
        label, confidence, _ = cam.get_latest_prediction()
        return Response({
            "label": label,
            "confidence": confidence,
        })
