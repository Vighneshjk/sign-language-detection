
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Layout from './components/Layout';
import Translator from './components/Translator';
import HistoryLog from './components/HistoryLog';
import Dashboard from './components/Dashboard';
import Guide from './components/Guide';
import Auth from './components/Auth';
import CinematicBg from './components/CinematicBg';
import { TranslationRecord } from './types';

/* ── Page transitions ────────────────────────────────────────────── */
const pageVariants = {
  initial: { opacity: 0, y: 14, scale: 0.985, filter: 'blur(4px)' },
  animate: { opacity: 1, y: 0, scale: 1.000, filter: 'blur(0px)' },
  exit: { opacity: 0, y: -8, scale: 0.990, filter: 'blur(2px)' },
};
const pageTransition = { duration: 0.45, ease: [0.16, 1, 0.3, 1] };

/* ── Cinematic boot loader ───────────────────────────────────────── */
const BootLoader: React.FC = () => {
  const [progress, setProgress] = useState(0);
  const [lineIdx, setLineIdx] = useState(0);
  const lines = [
    '> INIT_KERNEL_v4.2.0',
    '> LOADING_NEURAL_ENGINE',
    '> MOUNTING_MEDIAPIPE_HANDTRACKER',
    '> VERIFYING_JWT_TOKENS',
    '> CALIBRATING_CV2_SENSORS',
    '> WARMING_UP_CNN_MODEL',
    '> SYSTEM_READY ■',
  ];

  useEffect(() => {
    let i = 0;
    const id = setInterval(() => {
      i++;
      setProgress(Math.min(Math.round((i / lines.length) * 100), 100));
      setLineIdx(Math.min(i, lines.length - 1));
      if (i >= lines.length) clearInterval(id);
    }, 140);
    return () => clearInterval(id);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.04, filter: 'blur(8px)' }}
      transition={{ duration: 0.6 }}
      className="min-h-screen w-full flex flex-col items-center justify-center relative overflow-hidden"
      style={{ background: '#020408' }}
    >
      <CinematicBg />
      {/* Grain */}
      <div className="grain-overlay" />

      {/* Glow backdrop */}
      <div className="absolute inset-0 pointer-events-none" style={{
        background: 'radial-gradient(circle 400px at 50% 50%, rgba(0,70,255,0.08) 0%, transparent 70%)',
      }} />

      {/* Logo ring */}
      <div className="relative mb-10">
        {/* Outer ring */}
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
          className="absolute inset-0"
          style={{
            border: '1px solid transparent',
            borderTopColor: 'rgba(0,245,255,0.5)',
            borderRightColor: 'rgba(0,245,255,0.1)',
            borderRadius: '50%',
          }}
        />
        {/* Mid ring */}
        <motion.div
          animate={{ rotate: -360 }}
          transition={{ duration: 7, repeat: Infinity, ease: 'linear' }}
          className="absolute inset-[10px]"
          style={{
            border: '1px solid transparent',
            borderBottomColor: 'rgba(120,0,255,0.5)',
            borderLeftColor: 'rgba(120,0,255,0.1)',
            borderRadius: '50%',
          }}
        />
        {/* Inner ring */}
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
          className="absolute inset-[20px]"
          style={{
            border: '1px dashed rgba(0,245,255,0.15)',
            borderRadius: '50%',
          }}
        />
        {/* Icon center */}
        <div className="w-36 h-36 flex items-center justify-center">
          <motion.i
            animate={{ scale: [1, 1.08, 1] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
            className="fas fa-hand-spock text-5xl"
            style={{ color: '#00f5ff', filter: 'drop-shadow(0 0 18px rgba(0,245,255,0.95)) drop-shadow(0 0 40px rgba(0,245,255,0.4))' }}
          />
        </div>
      </div>

      {/* Brand */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35 }}
        className="text-center mb-12"
      >
        <h1 className="text-4xl font-black uppercase tracking-[0.5em] text-white font-orbitron mb-1"
          style={{ textShadow: '0 0 30px rgba(0,245,255,0.6), 0 0 80px rgba(0,245,255,0.2)' }}>
          SIGN<span style={{ color: '#00f5ff' }}>.</span>TALKER
        </h1>
        <p className="text-[9px] font-mono tracking-[0.5em] uppercase"
          style={{ color: 'rgba(0,245,255,0.35)' }}>
          Neural Sign Language Interface
        </p>
      </motion.div>

      {/* Progress */}
      <div className="w-80 space-y-4">
        <div className="w-full h-px rounded-full overflow-hidden bg-white/[0.04]">
          <motion.div
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.14 }}
            className="h-full"
            style={{
              background: 'linear-gradient(90deg, #0060ff, #00f5ff)',
              boxShadow: '0 0 16px rgba(0,245,255,0.7)',
            }}
          />
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[9px] font-mono text-slate-600 tracking-wider">
            {lines[lineIdx]}<span className="cursor text-cyan-500">_</span>
          </span>
          <span className="text-[9px] font-mono" style={{ color: 'rgba(0,245,255,0.5)' }}>
            {progress}%
          </span>
        </div>

        {/* Hex data scroll */}
        <div className="flex gap-2 overflow-hidden opacity-20">
          {Array.from({ length: 14 }).map((_, i) => (
            <motion.span
              key={i}
              animate={{ opacity: [0.2, 1, 0.2] }}
              transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.06 }}
              className="text-[7px] font-mono text-cyan-500 whitespace-nowrap"
            >
              {Math.floor(Math.random() * 0xffff).toString(16).toUpperCase().padStart(4, '0')}
            </motion.span>
          ))}
        </div>
      </div>
    </motion.div>
  );
};

/* ── Page header metadata ────────────────────────────────────────── */
const pageHeaders: Record<string, { title: string; sub: string; icon: string }> = {
  translate: { title: 'Neural Translate', sub: 'Real-time ISL → Speech · MediaPipe + CNN inference', icon: 'fa-microchip' },
  history: { title: 'Data Logs', sub: 'Archived gesture interpretation records', icon: 'fa-database' },
  dashboard: { title: 'Usage Stats', sub: 'Telemetry analytics · Gesture frequency heatmap', icon: 'fa-chart-line' },
  about: { title: 'Neural Archive', sub: 'Standard ISL gesture reference library', icon: 'fa-brain' },
};

/* ── Root App ────────────────────────────────────────────────────── */
const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState('translate');
  const [history, setHistory] = useState<TranslationRecord[]>([]);
  const [user, setUser] = useState<{ name: string; email: string } | null>(null);
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    const savedUser = localStorage.getItem('isl_user');
    const savedHistory = localStorage.getItem('isl_translation_history');
    if (savedUser) { try { setUser(JSON.parse(savedUser)); } catch (_) { } }
    if (savedHistory) { try { setHistory(JSON.parse(savedHistory)); } catch (_) { } }
    setTimeout(() => setBooting(false), 1200);
  }, []);

  useEffect(() => {
    if (history.length > 0) localStorage.setItem('isl_translation_history', JSON.stringify(history));
  }, [history]);

  const handleLogin = (u: { name: string; email: string }) => {
    setUser(u); localStorage.setItem('isl_user', JSON.stringify(u));
  };
  const handleLogout = () => {
    if (window.confirm('Terminate this session?')) {
      setUser(null); localStorage.removeItem('isl_user');
    }
  };
  const handleNewRecord = (r: TranslationRecord) => setHistory(p => [...p, r]);
  const clearHistory = () => {
    if (window.confirm('Purge all translation records?')) {
      setHistory([]); localStorage.removeItem('isl_translation_history');
    }
  };

  const renderPage = () => {
    switch (activeTab) {
      case 'translate': return <Translator onNewRecord={handleNewRecord} />;
      case 'history': return <HistoryLog history={history} onClear={clearHistory} />;
      case 'dashboard': return <Dashboard history={history} />;
      case 'about': return <Guide />;
      default: return <Translator onNewRecord={handleNewRecord} />;
    }
  };

  const header = pageHeaders[activeTab] ?? pageHeaders.translate;

  return (
    <AnimatePresence mode="wait">
      {booting ? (
        <BootLoader key="boot" />
      ) : !user ? (
        <motion.div key="auth"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}>
          <Auth onLogin={handleLogin} />
        </motion.div>
      ) : (
        <motion.div key="app"
          initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}>
          {/* Global grain overlay */}
          <div className="grain-overlay" />

          <Layout activeTab={activeTab} setActiveTab={setActiveTab} user={user} onLogout={handleLogout}>
            {/* Page Header */}
            <motion.header
              key={activeTab + '-hdr'}
              initial={{ opacity: 0, y: -14, filter: 'blur(4px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={{ duration: 0.4 }}
              className="mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4"
            >
              <div className="flex items-start gap-5">
                <motion.div
                  whileHover={{ scale: 1.1, rotate: 5 }}
                  className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 mt-1 relative"
                  style={{
                    background: 'linear-gradient(135deg, rgba(0,245,255,0.12), rgba(0,96,255,0.10))',
                    border: '1px solid rgba(0,245,255,0.2)',
                    boxShadow: '0 0 20px rgba(0,245,255,0.10)',
                  }}
                >
                  <div className="electric-arc absolute left-0 right-0 top-0" />
                  <i className={`fas ${header.icon} text-base`} style={{ color: '#00f5ff', filter: 'drop-shadow(0 0 6px rgba(0,245,255,0.9))' }} />
                </motion.div>
                <div>
                  <h2 className="text-2xl font-black text-white uppercase tracking-widest font-orbitron"
                    style={{ textShadow: '0 0 20px rgba(0,245,255,0.28)' }}>
                    {header.title}
                  </h2>
                  <p className="text-slate-500 text-[9px] font-black uppercase tracking-[0.35em] mt-1.5">{header.sub}</p>
                </div>
              </div>

              {activeTab === 'history' && history.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest"
                  style={{ background: 'rgba(0,245,255,0.06)', border: '1px solid rgba(0,245,255,0.14)', color: '#00f5ff' }}
                >
                  {history.length} entries
                </motion.div>
              )}
            </motion.header>

            {/* Page content transitions */}
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                variants={pageVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                transition={pageTransition}
              >
                {renderPage()}
              </motion.div>
            </AnimatePresence>
          </Layout>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default App;
