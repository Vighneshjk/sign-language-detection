from django.contrib import admin
from .models import TranslationHistory

@admin.register(TranslationHistory)
class TranslationHistoryAdmin(admin.ModelAdmin):
    list_display = ('user', 'input_gesture_label', 'translated_text', 'timestamp')
    list_filter = ('timestamp', 'user')
    search_fields = ('input_gesture_label', 'translated_text')
