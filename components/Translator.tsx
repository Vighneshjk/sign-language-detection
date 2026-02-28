
import React, { useRef, useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence, useMotionValue, useSpring } from 'framer-motion';
import { translateImageBase64, controlServerCamera, getServerCameraPrediction, SERVER_STREAM_URL } from '../services/api';
import { TranslationRecord } from '../types';
import HoloCard from './HoloCard';
import GlitchText from './GlitchText';
import TypeWriter from './TypeWriter';

// Helper for Browser TTS
const speak = (text: string) => {
  if (!window.speechSynthesis) return;
  window.speechSynthesis.cancel(); // Stop current speech
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 1.0;
  utterance.pitch = 1.0;
  window.speechSynthesis.speak(utterance);
};

interface TranslatorProps {
  onNewRecord: (record: TranslationRecord) => void;
}
type CamMode = 'browser' | 'server';
type DetectionMode = 'alphabet' | 'fluid'; // fluid = words + numbers sequence

/* ── Waveform bars decoration ──────────────────────────────────── */
const Waveform: React.FC<{ active: boolean }> = ({ active }) => (
  <div className="flex items-center gap-[2px] h-5">
    {Array.from({ length: 12 }).map((_, i) => (
      <motion.div
        key={i}
        animate={active ? {
          scaleY: [0.3, 1, 0.3, 0.7, 0.2, 1, 0.4],
          transition: { duration: 0.8 + i * 0.05, repeat: Infinity, delay: i * 0.06 }
        } : { scaleY: 0.15 }}
        className="w-[2px] rounded-full origin-center"
        style={{
          height: '20px',
          background: active
            ? `rgba(0, 245, 255, ${0.3 + (i % 3) * 0.2})`
            : 'rgba(255,255,255,0.06)',
          boxShadow: active ? '0 0 4px rgba(0,245,255,0.4)' : 'none',
        }}
      />
    ))}
  </div>
);

/* ── Corner frame decoration ───────────────────────────────────── */
const CornerFrame: React.FC = () => (
  <>
    {/* TL */}
    <div className="absolute top-4 left-4 w-6 h-6 pointer-events-none" style={{ borderTop: '2px solid rgba(0,245,255,0.55)', borderLeft: '2px solid rgba(0,245,255,0.55)' }} />
    {/* TR */}
    <div className="absolute top-4 right-4 w-6 h-6 pointer-events-none" style={{ borderTop: '2px solid rgba(0,245,255,0.55)', borderRight: '2px solid rgba(0,245,255,0.55)' }} />
    {/* BL */}
    <div className="absolute bottom-4 left-4 w-6 h-6 pointer-events-none" style={{ borderBottom: '2px solid rgba(0,245,255,0.55)', borderLeft: '2px solid rgba(0,245,255,0.55)' }} />
    {/* BR */}
    <div className="absolute bottom-4 right-4 w-6 h-6 pointer-events-none" style={{ borderBottom: '2px solid rgba(0,245,255,0.55)', borderRight: '2px solid rgba(0,245,255,0.55)' }} />
  </>
);

/* ── Main Translator ────────────────────────────────────────────── */
const Translator: React.FC<TranslatorProps> = ({ onNewRecord }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [isWebcamStarted, setIsWebcamStarted] = useState(false);
  const [isVideoReady, setIsVideoReady] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isMirrored, setIsMirrored] = useState(true);
  const [cameraMode, setCameraMode] = useState<'user' | 'environment'>('user');
  const [isInitializing, setIsInitializing] = useState(false);

  const [camMode, setCamMode] = useState<CamMode>('browser');
  const [serverCamRunning, setServerCamRunning] = useState(false);
  const [serverCamStarting, setServerCamStarting] = useState(false);
  const [streamKey, setStreamKey] = useState(0);

  const [translatedText, setTranslatedText] = useState('');
  const [confidence, setConfidence] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [annotatedImage, setAnnotatedImage] = useState<string | null>(null);
  const [frameCount, setFrameCount] = useState(0);
  const [detectionMode, setDetectionMode] = useState<DetectionMode>('alphabet');
  const [serverCamIndex, setServerCamIndex] = useState(0);
  const [isSpeechEnabled, setIsSpeechEnabled] = useState(false);

  /* ── Browser cam ──────────────────────────────────────────────── */
  const startWebcam = async () => {
    setError(null); setIsInitializing(true); setIsVideoReady(false);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: cameraMode },
        audio: false,
      });
      if (videoRef.current) { videoRef.current.srcObject = stream; setIsWebcamStarted(true); }
    } catch (err: any) {
      setIsInitializing(false);
      setError(err.name === 'NotAllowedError' ? 'Camera blocked — allow access in browser settings.' : 'Could not start camera.');
    }
  };

  const handleVideoLoad = () => { setIsVideoReady(true); setIsInitializing(false); videoRef.current?.play(); };

  const stopWebcam = () => {
    if (videoRef.current?.srcObject)
      (videoRef.current.srcObject as MediaStream).getTracks().forEach(t => t.stop());
    if (videoRef.current) videoRef.current.srcObject = null;
    setIsWebcamStarted(false); setIsVideoReady(false);
    setTranslatedText(''); setConfidence(0); setAnnotatedImage(null);
  };

  const captureAndTranslate = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current || isProcessing || !isWebcamStarted || !isVideoReady) return;
    setIsProcessing(true);
    const canvas = canvasRef.current, video = videoRef.current;
    const ctx = canvas.getContext('2d');
    try {
      if (ctx && video.videoWidth > 0) {
        canvas.width = video.videoWidth; canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = canvas.toDataURL('image/jpeg', 0.8).split(',')[1];
        const token = localStorage.getItem('isl_token');
        if (!token) { setError('Session expired. Please login again.'); return; }
        const result = await translateImageBase64(imageData, token, detectionMode);
        if (result.label) {
          setTranslatedText(result.label);
          setConfidence(result.confidence ?? 1.0);
          if (isSpeechEnabled) speak(result.label);
          if (result.annotated_image) setAnnotatedImage(result.annotated_image);
          setFrameCount(f => f + 1);
          onNewRecord({ id: Math.random().toString(36).substring(2, 9), timestamp: Date.now(), text: result.label, confidence: result.confidence ?? 1.0 });
        }
      }
    } catch (e) { console.error(e); } finally { setIsProcessing(false); }
  }, [isProcessing, isWebcamStarted, isVideoReady, onNewRecord, detectionMode]);

  /* ── Auto-stop on Unmount/Refresh ────────────────────────── */
  useEffect(() => {
    const handleUnload = () => {
      stopServerCamera();
    };
    window.addEventListener('beforeunload', handleUnload);
    return () => {
      window.removeEventListener('beforeunload', handleUnload);
      handleUnload();
    };
  }, []);

  useEffect(() => {
    if (camMode !== 'browser') return;
    let interval: number;
    // Faster capture for fluid/word mode (350ms), slower for static alphabet (800ms)
    const rate = detectionMode === 'fluid' ? 250 : 500;
    if (isWebcamStarted && isVideoReady) interval = window.setInterval(captureAndTranslate, rate);
    return () => clearInterval(interval);
  }, [camMode, isWebcamStarted, isVideoReady, captureAndTranslate, detectionMode]);

  /* ── Server cam ───────────────────────────────────────────────── */
  const startServerCamera = async () => {
    const token = localStorage.getItem('isl_token');
    if (!token) { setError('Auth token missing.'); return; }
    setServerCamStarting(true); setError(null);
    try {
      await controlServerCamera('start', token, serverCamIndex, detectionMode);
      setServerCamRunning(true); setStreamKey(k => k + 1);
    } catch (e: any) { setError(e.message || 'Server cam failed'); }
    finally { setServerCamStarting(false); }
  };

  const stopServerCamera = async () => {
    const token = localStorage.getItem('isl_token');
    if (token) { try { await controlServerCamera('stop', token); } catch (_) { } }
    setServerCamRunning(false); setTranslatedText(''); setConfidence(0);
  };

  useEffect(() => {
    if (camMode !== 'server' || !serverCamRunning) return;
    const token = localStorage.getItem('isl_token');
    if (!token) return;
    const poll = async () => {
      try {
        const result = await getServerCameraPrediction(token);
        if (result && result.label) {
          setTranslatedText(result.label);
          setConfidence(result.confidence);
          if (isSpeechEnabled) speak(result.label);
          setFrameCount(f => f + 1);
          onNewRecord({ id: Math.random().toString(36).substring(2, 9), timestamp: Date.now(), text: result.label, confidence: result.confidence });
        }
      } catch (_) { }
    };
    const interval = window.setInterval(poll, 300); // 300ms instead of 1000ms
    return () => clearInterval(interval);
  }, [camMode, serverCamRunning, onNewRecord]);

  useEffect(() => {
    if (camMode === 'server' && serverCamRunning) {
      const token = localStorage.getItem('isl_token');
      if (token) controlServerCamera('start', token, serverCamIndex, detectionMode).catch(() => { });
    }
  }, [detectionMode, camMode, serverCamRunning, serverCamIndex]);

  const handleModeSwitch = (mode: CamMode) => {
    if (mode === camMode) return;
    if (camMode === 'browser') stopWebcam();
    if (camMode === 'server') stopServerCamera();
    setTranslatedText(''); setConfidence(0); setAnnotatedImage(null); setError(null);
    setCamMode(mode);
  };

  const videoReady = camMode === 'server' ? serverCamRunning : (isWebcamStarted && isVideoReady);
  const activeCamera = camMode === 'server' ? serverCamRunning : isWebcamStarted;

  return (
    <div className="space-y-8 max-w-6xl mx-auto">

      <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row items-center justify-center gap-4">

        {/* Cam Source Selector */}
        <div className="flex p-1 rounded-2xl relative overflow-hidden"
          style={{ background: 'rgba(0,0,0,0.5)', border: '1px solid rgba(0,245,255,0.08)' }}>
          {[
            { id: 'browser', icon: 'fa-globe', label: 'Local Sensors' },
            { id: 'server', icon: 'fa-microchip', label: 'Edge Engine' },
          ].map(m => (
            <motion.button
              key={m.id}
              onClick={() => handleModeSwitch(m.id as CamMode)}
              className="px-5 py-2 rounded-xl text-[9px] uppercase font-black tracking-[0.2em] flex items-center gap-3 relative transition-all font-orbitron"
              style={{
                background: camMode === m.id ? 'rgba(0,245,255,0.1)' : 'transparent',
                color: camMode === m.id ? '#00f5ff' : '#475569',
              }}
            >
              <i className={`fas ${m.icon}`} />
              {m.label}
            </motion.button>
          ))}
        </div>

        {/* Neural Mode Selector */}
        <div className="flex p-1 rounded-2xl relative overflow-hidden"
          style={{ background: 'rgba(0,0,0,0.5)', border: '1px solid rgba(120,0,255,0.12)' }}>
          {[
            { id: 'alphabet', icon: 'fa-font', label: 'Alphabet' },
            { id: 'fluid', icon: 'fa-wave-square', label: 'Words + Numbers' },
          ].map(m => (
            <motion.button
              key={m.id}
              onClick={() => setDetectionMode(m.id as DetectionMode)}
              className="px-5 py-2 rounded-xl text-[9px] uppercase font-black tracking-[0.2em] flex items-center gap-3 transition-all font-orbitron"
              style={{
                background: detectionMode === m.id ? 'rgba(120,0,255,0.15)' : 'transparent',
                color: detectionMode === m.id ? '#a855f7' : '#475569',
              }}
            >
              <i className={`fas ${m.icon}`} />
              {m.label}
            </motion.button>
          ))}
        </div>

        {/* Speech Toggle */}
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setIsSpeechEnabled(!isSpeechEnabled)}
          className={`flex items-center gap-3 px-5 py-2 rounded-2xl text-[9px] uppercase font-black tracking-[0.2em] transition-all font-orbitron border ${isSpeechEnabled
            ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400'
            : 'bg-slate-900/50 border-white/10 text-slate-500'
            }`}
        >
          <i className={`fas ${isSpeechEnabled ? 'fa-volume-up' : 'fa-volume-mute'}`} />
          Speech: {isSpeechEnabled ? 'ON' : 'OFF'}
        </motion.button>
      </motion.div>

      {/* Mode help tip */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-2xl mx-auto px-6 py-4 rounded-2xl"
        style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)' }}>
        <p className="text-[10px] text-slate-500 text-center leading-relaxed font-orbitron">
          <span className="text-cyan-500 font-black uppercase tracking-widest mr-2">
            {camMode === 'browser' ? 'Mode: Browser-Direct (Local Sensors)' : 'Mode: CV2-Server (Edge Engine)'}
          </span>
          <br />
          {camMode === 'browser'
            ? "Uses YOUR device camera (browser-based). If your browser webcam is green/active, this is working correctly. No server-side CV2 required."
            : "Uses the camera connected to the PYTHON server. The 'Input Index' chooses which physical camera is opened on that machine. Index 0 is standard."
          }
        </p>
      </motion.div>

      <div className="flex flex-col lg:flex-row gap-8 items-stretch">

        {/* ── Camera Viewfinder ──────────────────────────────────────── */}
        <motion.div initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }} className="flex-1 relative group">
          {/* Outer glow ring */}
          <div className="absolute -inset-[1px] rounded-[2rem] opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none"
            style={{ background: 'linear-gradient(135deg, rgba(0,245,255,0.12), rgba(120,0,255,0.08))', filter: 'blur(1px)' }} />

          <div className="relative rounded-[2rem] overflow-hidden border min-h-[460px] flex flex-col"
            style={{ background: 'rgba(2,5,12,0.85)', border: '1px solid rgba(0,245,255,0.08)', backdropFilter: 'blur(20px)' }}>

            {/* Scanline */}
            {videoReady && <div className="scanline" />}

            {/* Corner brackets */}
            <CornerFrame />

            {/* Electric arc top */}
            <div className="electric-arc" style={{ top: 0 }} />

            {/* Loading overlays */}
            <AnimatePresence>
              {(isInitializing || serverCamStarting) && (
                <motion.div key="loading"
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="absolute inset-0 z-40 flex flex-col items-center justify-center"
                  style={{ background: 'rgba(2,5,12,0.92)', backdropFilter: 'blur(16px)' }}>
                  <div className="relative w-24 h-24 mb-8">
                    <motion.div animate={{ rotate: 360 }} transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
                      className="absolute inset-0 rounded-full"
                      style={{ border: '2px solid transparent', borderTopColor: '#00f5ff', borderRightColor: 'rgba(0,245,255,0.1)' }} />
                    <motion.div animate={{ rotate: -360 }} transition={{ duration: 2.5, repeat: Infinity, ease: 'linear' }}
                      className="absolute inset-[8px] rounded-full"
                      style={{ border: '1px solid transparent', borderBottomColor: 'rgba(120,0,255,0.6)', borderLeftColor: 'rgba(120,0,255,0.1)' }} />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <motion.i animate={{ opacity: [0.4, 1, 0.4] }} transition={{ duration: 1.5, repeat: Infinity }}
                        className="fas fa-satellite text-2xl" style={{ color: '#00f5ff', filter: 'drop-shadow(0 0 10px rgba(0,245,255,0.9))' }} />
                    </div>
                  </div>
                  <p className="text-[10px] font-black text-white uppercase tracking-[0.4em] font-orbitron mb-2">
                    {camMode === 'server' ? 'Mounting CV2 Capture' : 'Syncing Neural Link'}
                  </p>
                  <TypeWriter
                    lines={
                      detectionMode === 'fluid'
                        ? ['INITIALIZING_SEQUENTIAL_LSTM', 'BUFFERING_SENSORY_DATA', 'ACTIVATING_WORD_ARCHIVE']
                        : ['SCANNING_HARDWARE', 'CHECKING_PERMISSIONS', 'LOADING_HANDTRACKER', 'INITIALIZING_CNN']
                    }
                    className="text-[9px] font-mono text-cyan-500/40 tracking-widest uppercase"
                    speed={45} loop pauseMs={600}
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Status bar (when active) */}
            {videoReady && (
              <div className="absolute top-6 left-0 right-0 z-20 flex justify-between px-8 items-center">
                <div className="flex items-center gap-3 px-4 py-2 rounded-xl"
                  style={{ background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(12px)', border: '1px solid rgba(255,255,255,0.06)' }}>
                  <motion.div animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 1.2, repeat: Infinity }}
                    className="w-2 h-2 rounded-full" style={{ background: '#4ade80', boxShadow: '0 0 8px #4ade80' }} />
                  <span className="text-[9px] font-black text-white tracking-[0.2em] uppercase font-orbitron">
                    {camMode === 'server' ? 'Edge Feed Live' : 'Visual Feed Live'}
                  </span>
                  <div className="h-3 w-px bg-white/10 mx-1" />
                  <Waveform active={isProcessing} />
                </div>
                <div className="flex items-center gap-2">
                  {camMode === 'browser' && (
                    <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
                      onClick={() => setIsMirrored(p => !p)}
                      className="w-9 h-9 rounded-xl text-xs flex items-center justify-center transition-all"
                      style={{ background: isMirrored ? 'rgba(0,245,255,0.15)' : 'rgba(0,0,0,0.6)', border: `1px solid ${isMirrored ? 'rgba(0,245,255,0.3)' : 'rgba(255,255,255,0.06)'}`, color: isMirrored ? '#00f5ff' : '#475569' }}>
                      <i className="fas fa-arrows-alt-h" />
                    </motion.button>
                  )}
                  <motion.button whileHover={{ scale: 1.1, backgroundColor: '#ef4444' }} whileTap={{ scale: 0.9 }}
                    onClick={camMode === 'server' ? stopServerCamera : stopWebcam}
                    className="w-9 h-9 rounded-xl text-xs flex items-center justify-center transition-all"
                    style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.25)', color: '#f87171' }}>
                    <i className="fas fa-power-off" />
                  </motion.button>
                </div>
              </div>
            )}

            {/* Video / start buttons */}
            <div className="flex-1 flex items-center justify-center bg-black/30" style={{ minHeight: '360px' }}>
              {camMode === 'browser' ? (
                !isWebcamStarted ? (
                  <div className="text-center p-10">
                    <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 4, repeat: Infinity }}
                      className="w-20 h-20 rounded-full mx-auto mb-8 flex items-center justify-center relative"
                      style={{ background: 'rgba(0,245,255,0.04)', border: '1px solid rgba(0,245,255,0.15)' }}>
                      <div className="absolute inset-0 rounded-full animate-ping" style={{ border: '1px solid rgba(0,245,255,0.1)', animationDuration: '2.5s' }} />
                      <i className="fas fa-video text-3xl" style={{ color: 'rgba(0,245,255,0.3)' }} />
                    </motion.div>
                    <h3 className="text-lg font-black text-white uppercase tracking-[0.25em] font-orbitron mb-3">Sensors Offline</h3>
                    <p className="text-slate-600 text-[10px] uppercase tracking-widest font-bold mb-8 max-w-xs mx-auto leading-loose">
                      Initialize local optical sensors to begin real-time ISL decoding.
                    </p>
                    <motion.button onClick={startWebcam}
                      whileHover={{ scale: 1.05, boxShadow: '0 0 40px rgba(0,245,255,0.35)', borderColor: 'rgba(0,245,255,0.5)' }}
                      whileTap={{ scale: 0.95 }}
                      className="px-12 py-4 rounded-xl font-black uppercase text-[10px] tracking-[0.25em] font-orbitron"
                      style={{ background: 'linear-gradient(135deg, rgba(0,245,255,0.9), rgba(0,80,255,0.9))', color: '#020408', boxShadow: '0 0 20px rgba(0,245,255,0.2)' }}>
                      <i className="fas fa-bolt mr-3" />Fire Sensors
                    </motion.button>
                  </div>
                ) : (
                  <video ref={videoRef} autoPlay muted playsInline onLoadedData={handleVideoLoad}
                    className={`w-full h-full object-cover transition-all duration-1000 ${isMirrored ? 'scale-x-[-1]' : ''} ${isVideoReady ? 'opacity-100' : 'opacity-0'}`}
                    style={{ minHeight: '360px' }} />
                )
              ) : (
                !serverCamRunning ? (
                  <div className="text-center p-10">
                    <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 4, repeat: Infinity }}
                      className="w-20 h-20 rounded-full mx-auto mb-8 flex items-center justify-center relative"
                      style={{ background: 'rgba(0,245,255,0.04)', border: '1px solid rgba(0,245,255,0.15)' }}>
                      <div className="absolute inset-0 rounded-full animate-ping" style={{ border: '1px solid rgba(0,245,255,0.1)', animationDuration: '2.5s' }} />
                      <i className="fas fa-server text-3xl" style={{ color: 'rgba(0,245,255,0.3)' }} />
                    </motion.div>
                    <h3 className="text-lg font-black text-white uppercase tracking-[0.25em] font-orbitron mb-3">Edge Engine Idle</h3>
                    <p className="text-slate-600 text-[10px] uppercase tracking-widest font-bold mb-8 max-w-xs mx-auto leading-loose">
                      Mount <code className="text-cyan-700 text-[9px] bg-white/5 px-1.5 py-0.5 rounded">cv2.VideoCapture({serverCamIndex})</code> on the inference server.
                    </p>

                    <div className="flex items-center justify-center gap-4 mb-8">
                      <span className="text-[9px] font-mono text-slate-500 uppercase">Input Index:</span>
                      <input
                        type="number"
                        min="0" max="5"
                        value={serverCamIndex}
                        onChange={(e) => setServerCamIndex(parseInt(e.target.value) || 0)}
                        className="w-12 bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-cyan-400 text-center font-mono focus:outline-none focus:border-cyan-500"
                      />
                    </div>
                    <motion.button onClick={startServerCamera}
                      whileHover={{ scale: 1.05, boxShadow: '0 0 40px rgba(0,245,255,0.35)' }}
                      whileTap={{ scale: 0.95 }}
                      className="px-12 py-4 rounded-xl font-black uppercase text-[10px] tracking-[0.25em] font-orbitron"
                      style={{ background: 'linear-gradient(135deg, rgba(0,245,255,0.9), rgba(0,80,255,0.9))', color: '#020408', boxShadow: '0 0 20px rgba(0,245,255,0.2)' }}>
                      <i className="fas fa-bolt mr-3" />Mount Server Cam
                    </motion.button>
                  </div>
                ) : (
                  <img key={streamKey} src={`${SERVER_STREAM_URL}?t=${streamKey}`} alt="MJPEG"
                    className="w-full h-full object-cover" style={{ minHeight: '360px' }}
                    onError={() => setError('Feed disconnected. Re-mount server sensors.')} />
                )
              )}
            </div>

            {/* Bottom telemetry strip */}
            {videoReady && (
              <div className="flex items-center gap-4 px-6 py-3"
                style={{ borderTop: '1px solid rgba(0,245,255,0.06)', background: 'rgba(0,0,0,0.4)' }}>
                <div className="flex items-center gap-2">
                  <span className="w-1 h-3 rounded-full" style={{ background: isProcessing ? '#00f5ff' : 'rgba(255,255,255,0.1)', boxShadow: isProcessing ? '0 0 4px #00f5ff' : 'none' }} />
                  <span className="text-[8px] font-mono text-slate-700 uppercase tracking-widest">
                    {isProcessing ? 'inference_running' : 'idle'}
                  </span>
                </div>
                <div className="h-3 w-px bg-white/5" />
                <span className="text-[8px] font-mono text-slate-700 uppercase tracking-widest">frames: {frameCount}</span>
                <div className="h-3 w-px bg-white/5" />
                <span className="text-[8px] font-mono text-slate-700 uppercase tracking-widest">mode: {camMode.toUpperCase()}</span>
                <span className="ml-auto text-[8px] font-mono text-slate-700">CAM_ID:0x{camMode === 'server' ? 'SRV' : 'LOC'}_01</span>
              </div>
            )}

            <canvas ref={canvasRef} className="hidden" />
          </div>
        </motion.div>

        {/* ── Translation Output ──────────────────────────────────── */}
        <motion.div initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }} className="lg:w-[340px] flex flex-col gap-6">
          <HoloCard depth={8} glare borderGlow className="rounded-[2rem] flex-1">
            <div className="p-8 flex flex-col h-full min-h-[460px]"
              style={{ background: 'rgba(4,10,22,0.9)', borderRadius: '31px' }}>

              {/* Header */}
              <div className="flex items-center justify-between mb-8 shrink-0">
                <div>
                  <p className="text-[9px] font-black uppercase tracking-[0.35em] text-slate-600 font-orbitron">Neural Output</p>
                  <p className="text-[8px] font-mono mt-0.5" style={{ color: 'rgba(0,245,255,0.3)' }}>Signal decoder v4.2</p>
                </div>
                <Waveform active={!!(videoReady && translatedText)} />
              </div>

              {/* Signal area */}
              <div className="flex-1 flex flex-col items-center justify-center text-center relative">
                <AnimatePresence mode="wait">
                  {isProcessing && !translatedText ? (
                    <motion.div key="spin"
                      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                      className="flex flex-col items-center gap-6">
                      <div className="relative w-14 h-14">
                        <motion.div animate={{ rotate: 360 }} transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
                          className="absolute inset-0 rounded-full"
                          style={{ border: '2px solid transparent', borderTopColor: '#00f5ff', borderRightColor: 'rgba(0,245,255,0.1)' }} />
                        <motion.div animate={{ rotate: -360 }} transition={{ duration: 1.8, repeat: Infinity, ease: 'linear' }}
                          className="absolute inset-[5px] rounded-full"
                          style={{ border: '1px solid transparent', borderBottomColor: 'rgba(120,0,255,0.5)' }} />
                      </div>
                      <TypeWriter lines={['DECODING_TOKENS', 'RUNNING_CNN_FORWARD', 'EXTRACTING_FEATURES']}
                        className="text-[9px] font-mono text-cyan-500/40 tracking-widest uppercase"
                        speed={38} loop pauseMs={500} />
                    </motion.div>

                  ) : translatedText ? (
                    <motion.div key="result"
                      initial={{ opacity: 0, scale: 0.85, y: 12 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      transition={{ type: 'spring', stiffness: 300, damping: 22 }}
                      className="w-full flex flex-col items-center">

                      {/* Giant glitch letter */}
                      <div className="relative mb-8">
                        <div className="absolute -inset-16 rounded-full pointer-events-none"
                          style={{ background: 'radial-gradient(circle, rgba(0,245,255,0.08) 0%, transparent 70%)', filter: 'blur(20px)' }} />
                        <GlitchText text={translatedText} tag="h3" interval={2500}
                          className="text-[100px] leading-none font-black text-white italic font-orbitron"
                          style={{ textShadow: '0 0 40px rgba(0,245,255,0.5), 0 0 100px rgba(0,245,255,0.15)' }} />
                      </div>

                      {/* Confidence */}
                      <div className="w-full space-y-2 mb-4">
                        <div className="flex justify-between items-center text-[9px] font-black uppercase tracking-widest">
                          <span className="text-slate-600 font-orbitron">Confidence</span>
                          <span className="font-mono" style={{ color: confidence > 0.8 ? '#4ade80' : confidence > 0.5 ? '#facc15' : '#f87171' }}>
                            {Math.round(confidence * 100)}%
                          </span>
                        </div>
                        <div className="w-full h-1 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.04)' }}>
                          <motion.div
                            animate={{ width: `${confidence * 100}%` }}
                            transition={{ duration: 0.6 }}
                            className="h-full rounded-full"
                            style={{
                              background: confidence > 0.8 ? 'linear-gradient(90deg, #4ade80, #22d3ee)' : confidence > 0.5 ? '#facc15' : '#f87171',
                              boxShadow: `0 0 8px ${confidence > 0.8 ? '#4ade80' : confidence > 0.5 ? '#facc15' : '#f87171'}`,
                            }}
                          />
                        </div>
                      </div>

                      {/* Annotated skeleton */}
                      {annotatedImage && camMode === 'browser' && (
                        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
                          className="relative w-full aspect-video rounded-xl overflow-hidden border group"
                          style={{ border: '1px solid rgba(0,245,255,0.12)' }}>
                          <img src={`data:image/jpeg;base64,${annotatedImage}`} alt="Skeleton"
                            className="w-full h-full object-cover opacity-50 group-hover:opacity-100 transition-all duration-700 grayscale group-hover:grayscale-0" />
                          <div className="absolute inset-0 pointer-events-none" style={{ background: 'linear-gradient(180deg, transparent 60%, rgba(0,245,255,0.06))' }} />
                          <div className="absolute top-2 left-2 px-2 py-1 rounded text-[7px] font-mono uppercase tracking-widest"
                            style={{ background: 'rgba(0,0,0,0.7)', color: '#00f5ff', border: '1px solid rgba(0,245,255,0.15)' }}>
                            SKELETON_MESH
                          </div>
                        </motion.div>
                      )}
                    </motion.div>

                  ) : (
                    <motion.div key="empty" className="flex flex-col items-center gap-6 opacity-20">
                      <motion.div animate={{ y: [0, -6, 0] }} transition={{ duration: 4, repeat: Infinity }}>
                        <div className="w-16 h-16 rounded-full border border-dashed flex items-center justify-center"
                          style={{ borderColor: 'rgba(0,245,255,0.2)' }}>
                          <i className="fas fa-hand-holding-heart text-2xl" style={{ color: 'rgba(0,245,255,0.4)' }} />
                        </div>
                      </motion.div>
                      <TypeWriter lines={['AWAITING_INPUT', 'NEURAL_STANDBY', 'SHOW_HAND_GESTURE']}
                        className="text-[9px] font-mono text-cyan-600/60 tracking-[0.3em] uppercase"
                        speed={50} loop pauseMs={1200} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Controls */}
              <div className="space-y-3 mt-8 shrink-0">
                <motion.button disabled={!translatedText}
                  whileHover={{ scale: 1.03, borderColor: 'rgba(0,245,255,0.4)', color: '#00f5ff' }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => {
                    if (!translatedText) return;
                    const u = new SpeechSynthesisUtterance(translatedText);
                    u.lang = 'en-IN'; window.speechSynthesis.speak(u);
                  }}
                  className="w-full py-3.5 rounded-xl text-[9px] font-black uppercase tracking-[0.25em] flex items-center justify-center gap-3 transition-all font-orbitron disabled:opacity-10"
                  style={{ background: 'rgba(0,245,255,0.06)', border: '1px solid rgba(0,245,255,0.12)', color: '#64748b' }}>
                  <i className="fas fa-volume-high" />Synthesize Speech
                </motion.button>

                {activeCamera && (
                  <motion.button
                    whileHover={{ scale: 1.02, backgroundColor: 'rgba(239,68,68,0.15)', borderColor: 'rgba(239,68,68,0.3)', color: '#f87171' }}
                    whileTap={{ scale: 0.97 }}
                    onClick={camMode === 'server' ? stopServerCamera : stopWebcam}
                    className="w-full py-3.5 rounded-xl text-[9px] font-black uppercase tracking-[0.25em] flex items-center justify-center gap-3 transition-all font-orbitron"
                    style={{ background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.15)', color: '#ef4444' }}>
                    <i className="fas fa-power-off" />Shutdown Sensors
                  </motion.button>
                )}
              </div>
            </div>
          </HoloCard>
        </motion.div>
      </div>

      {/* Error toast */}
      <AnimatePresence>
        {error && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }}
            className="flex items-center gap-4 p-5 rounded-2xl shadow-2xl"
            style={{ background: 'rgba(255,0,60,0.07)', border: '1px solid rgba(255,0,60,0.2)' }}>
            <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: 'rgba(255,0,60,0.12)', color: '#f87171' }}>
              <i className="fas fa-triangle-exclamation text-xs" />
            </div>
            <p className="flex-1 text-[10px] font-bold uppercase tracking-widest text-red-300">{error}</p>
            <button onClick={() => setError(null)} className="p-1.5 text-slate-600 hover:text-white transition-colors text-xs">
              <i className="fas fa-times" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Translator;
