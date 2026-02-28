FROM python:3.9-slim

# Install system dependencies
# libgl1-mesa-glx: for cv2
# libglib2.0-0: for cv2
# espeak: for potential TTS engines if needed (though gTTS uses online api)
RUN apt-get update && apt-get install -y \
    libgl1-mesa-glx \
    libglib2.0-0 \
    gcc \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Expose port
EXPOSE 8000

# Run command
CMD ["gunicorn", "--bind", "0.0.0.0:8000", "core.wsgi:application"]
