from django.db import models
from django.contrib.auth.models import User

class TranslationHistory(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    input_gesture_label = models.CharField(max_length=100) # Predicted class
    translated_text = models.CharField(max_length=255)
    timestamp = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        return f"{self.user.username} - {self.translated_text} at {self.timestamp}"
