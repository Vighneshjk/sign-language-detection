const API_BASE_URL = 'http://127.0.0.1:8000/api';

export const registerUser = async (userData: any) => {
    const response = await fetch(`${API_BASE_URL}/auth/register/`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(userData),
    });
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(JSON.stringify(errorData));
    }
    return response.json();
};

export const loginUser = async (credentials: any) => {
    const response = await fetch(`${API_BASE_URL}/auth/login/`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(credentials),
    });
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(JSON.stringify(errorData)); // Return full error details
    }
    return response.json();
};

export const translateImage = async (imageFile: File, token: string, mode: string = 'fluid') => {
    const formData = new FormData();
    formData.append('image', imageFile);
    formData.append('mode', mode);

    const response = await fetch(`${API_BASE_URL}/translation/translate/`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${token}`,
        },
        body: formData,
    });

    if (!response.ok) {
        if (response.status === 401) {
            throw new Error('Unauthorized');
        }
        try {
            const errorData = await response.json();
            throw new Error(JSON.stringify(errorData));
        } catch (e) {
            throw new Error('Translation failed');
        }
    }
    return response.json();
};

export const translateImageBase64 = async (base64Image: string, token: string, mode: string = 'fluid') => {
    // Convert base64 to blob
    const byteString = atob(base64Image);
    const ab = new ArrayBuffer(byteString.length);
    const ia = new Uint8Array(ab);
    for (let i = 0; i < byteString.length; i++) {
        ia[i] = byteString.charCodeAt(i);
    }
    const blob = new Blob([ab], { type: 'image/jpeg' });
    const file = new File([blob], "capture.jpg", { type: "image/jpeg" });

    return translateImage(file, token, mode);
};

// ─── Server-Side cv2 Camera API ────────────────────────────────────────────

/** URL of the MJPEG stream (no auth required, for <img> src) */
export const SERVER_STREAM_URL = `http://127.0.0.1:8000/api/translation/stream/`;

export const controlServerCamera = async (
    action: 'start' | 'stop',
    token: string,
    cameraIndex: number = 0,
    mode: string = 'fluid'
) => {
    const response = await fetch(`${API_BASE_URL}/translation/camera/`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ action, camera_index: cameraIndex, mode }),
    });
    if (!response.ok) {
        let errorMsg = `Camera ${action} failed`;
        try {
            const err = await response.json();
            errorMsg = err.error || err.detail || errorMsg;
        } catch (_) { }
        throw new Error(errorMsg);
    }
    return response.json();
};

export const getServerCameraStatus = async (token: string) => {
    const response = await fetch(`${API_BASE_URL}/translation/camera/`, {
        method: 'GET',
        headers: { 'Authorization': `Bearer ${token}` },
    });
    if (!response.ok) throw new Error('Status check failed');
    return response.json() as Promise<{ running: boolean; error: string | null }>;
};

export const getServerCameraPrediction = async (token: string) => {
    const response = await fetch(`${API_BASE_URL}/translation/camera/prediction/`, {
        method: 'GET',
        headers: { 'Authorization': `Bearer ${token}` },
    });
    if (!response.ok) {
        if (response.status === 503) return null;
        throw new Error('Prediction fetch failed');
    }
    return response.json() as Promise<{ label: string; confidence: number }>;
};

