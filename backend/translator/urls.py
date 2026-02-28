from django.urls import path
from .views import (
    TranslateView, HistoryView, AnalyticsView,
    CameraControlView, VideoStreamView, CameraLatestPredictionView,
)

urlpatterns = [
    path('translate/', TranslateView.as_view(), name='translate'),
    path('history/', HistoryView.as_view(), name='history'),
    path('analytics/', AnalyticsView.as_view(), name='analytics'),

    # cv2 Server-Camera endpoints
    path('camera/', CameraControlView.as_view(), name='camera-control'),
    path('stream/', VideoStreamView.as_view(), name='video-stream'),
    path('camera/prediction/', CameraLatestPredictionView.as_view(), name='camera-prediction'),
]
