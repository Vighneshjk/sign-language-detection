
import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import GhostCursor from './GhostCursor';
import CinematicBg from './CinematicBg';
import GlitchText from './GlitchText';

interface LayoutProps {
  children: React.ReactNode;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  user: { name: string; email: string } | null;
  onLogout: () => void;
}

const navItems = [
  { id: 'translate', icon: 'fa-microchip', label: 'NEURAL LINK', sub: 'Translate' },
  { id: 'history', icon: 'fa-database', label: 'DATA LOGS', sub: 'History' },
  { id: 'dashboard', icon: 'fa-project-diagram', label: 'DASHBOARD', sub: 'Analytics' },
  { id: 'about', icon: 'fa-brain', label: 'ISL CORE', sub: 'Guide' },
];

/* ── Hex data-stream column ──────────────────────────────────────── */
const DataStream: React.FC = () => {
  const chars = '01ΨΩ∑βδ∂∇≠≈⟨⟩FE9A'.split('');
  const rows = Array.from({ length: 18 });
  return (
    <div className="absolute inset-y-0 right-3 flex flex-col justify-around pointer-events-none">
      {rows.map((_, i) => (
        <motion.span
          key={i}
          animate={{ opacity: [0.04, 0.18, 0.04] }}
          transition={{ duration: 2.5 + i * 0.18, repeat: Infinity, delay: i * 0.12 }}
          className="text-[7px] font-mono"
          style={{ color: '#00f5ff' }}
        >
          {chars[Math.floor(Math.random() * chars.length)]}
        </motion.span>
      ))}
    </div>
  );
};

const Layout: React.FC<LayoutProps> = ({ children, activeTab, setActiveTab, user, onLogout }) => {
  const clockRef = useRef<HTMLSpanElement>(null);
  const [fps, setFps] = useState(60);

  /* Live clock */
  useEffect(() => {
    const tick = () => {
      if (clockRef.current) {
        clockRef.current.textContent = new Date().toLocaleTimeString('en-US', { hour12: false });
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  /* Fake FPS counter for aesthetic */
  useEffect(() => {
    let then = performance.now();
    let rafId: number;
    const measure = (now: number) => {
      const delta = now - then;
      then = now;
      setFps(Math.round(Math.min(1000 / delta, 60)));
      rafId = requestAnimationFrame(measure);
    };
    rafId = requestAnimationFrame(measure);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="min-h-screen flex flex-col md:flex-row text-slate-100 relative" style={{ background: '#020408' }}>
      <CinematicBg />

      <GhostCursor
        color="#00f5ff"
        brightness={1} edgeIntensity={0} trailLength={65} inertia={0.5}
        grainIntensity={0.02} bloomStrength={0.18} bloomRadius={1.3}
        bloomThreshold={0.018} fadeDelayMs={700} fadeDurationMs={1100} zIndex={0}
      />

      {/* ── Mobile Nav ─────────────────────────────────────────────── */}
      <nav className="md:hidden flex justify-around sticky top-0 z-50 p-3"
        style={{ background: 'rgba(2,4,8,0.92)', backdropFilter: 'blur(20px)', borderBottom: '1px solid rgba(0,245,255,0.07)' }}>
        <div className="electric-arc absolute left-0 right-0 bottom-0" />
        {navItems.map(item => (
          <button key={item.id} onClick={() => setActiveTab(item.id)}
            className="flex flex-col items-center gap-1 relative px-3 py-1">
            <i className={`fas ${item.icon} text-base transition-all duration-300`}
              style={{
                color: activeTab === item.id ? '#00f5ff' : '#374151',
                filter: activeTab === item.id ? 'drop-shadow(0 0 8px rgba(0,245,255,0.9))' : 'none'
              }} />
            <span className="text-[8px] font-black tracking-wider uppercase transition-colors"
              style={{ color: activeTab === item.id ? '#00f5ff' : '#475569' }}>
              {item.sub}
            </span>
            {activeTab === item.id && (
              <motion.div layoutId="mobile-pip"
                className="absolute -bottom-3 left-1/2 -translate-x-1/2 w-5 h-0.5 rounded-full"
                style={{ background: '#00f5ff', boxShadow: '0 0 10px rgba(0,245,255,0.9)' }} />
            )}
          </button>
        ))}
      </nav>

      {/* ── Sidebar ────────────────────────────────────────────────── */}
      <motion.aside
        initial={{ x: -30, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="hidden md:flex flex-col w-[280px] h-screen sticky top-0 z-20 relative overflow-hidden"
        style={{
          background: 'rgba(2,5,12,0.92)', backdropFilter: 'blur(30px)',
          borderRight: '1px solid rgba(0,245,255,0.07)', boxShadow: '4px 0 50px rgba(0,0,0,0.6)'
        }}
      >
        {/* Right edge data streams */}
        <DataStream />

        {/* Top electric arc */}
        <div className="electric-arc" style={{ top: 0 }} />

        {/* ── Brand ── */}
        <div className="p-7 pb-4 relative">
          <div className="flex items-center gap-3 mb-3">
            <div className="relative w-10 h-10 rounded-xl flex items-center justify-center overflow-hidden shrink-0"
              style={{
                background: 'linear-gradient(135deg, rgba(0,245,255,0.18), rgba(0,80,255,0.14))',
                border: '1px solid rgba(0,245,255,0.28)', boxShadow: '0 0 20px rgba(0,245,255,0.18)'
              }}>
              <motion.div animate={{ rotate: 360 }} transition={{ duration: 7, repeat: Infinity, ease: 'linear' }}
                className="absolute inset-0"
                style={{ background: 'conic-gradient(from 0deg, transparent 70%, rgba(0,245,255,0.5) 85%, transparent)' }} />
              <i className="fas fa-eye text-sm relative z-10"
                style={{ color: '#00f5ff', filter: 'drop-shadow(0 0 6px rgba(0,245,255,1))' }} />
            </div>
            <div>
              <GlitchText text="SIGN.TALKER" tag="h1" interval={5000}
                className="text-lg font-black tracking-widest text-white font-orbitron block"
                style={{ textShadow: '0 0 18px rgba(0,245,255,0.45)' }} />
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse"
                  style={{ boxShadow: '0 0 5px #4ade80' }} />
                <span className="text-[8px] font-mono uppercase tracking-widest"
                  style={{ color: 'rgba(0,245,255,0.4)' }}>Online · v4.2</span>
              </div>
            </div>
          </div>

          {/* System telemetry row */}
          <div className="flex gap-2 mt-3">
            {[
              { label: 'TIME', value: null, isRef: true },
              { label: 'FPS', value: `${fps}`, isRef: false },
            ].map(s => (
              <div key={s.label} className="flex-1 rounded-lg px-2 py-1.5 flex justify-between items-center"
                style={{ background: 'rgba(0,0,0,0.4)', border: '1px solid rgba(255,255,255,0.04)' }}>
                <span className="text-[7px] font-mono text-slate-600 uppercase">{s.label}</span>
                {s.isRef
                  ? <span ref={clockRef} className="text-[8px] font-mono" style={{ color: 'rgba(0,245,255,0.6)' }} />
                  : <span className="text-[8px] font-mono" style={{ color: fps >= 55 ? '#4ade80' : fps >= 30 ? '#facc15' : '#f87171' }}>{s.value}</span>
                }
              </div>
            ))}
          </div>
        </div>

        {/* Divider */}
        <div className="mx-6 h-px" style={{ background: 'linear-gradient(90deg, transparent, rgba(0,245,255,0.18), transparent)' }} />

        {/* ── Navigation ── */}
        <nav className="flex-1 px-4 py-5 space-y-1 overflow-y-auto custom-scrollbar">
          <p className="text-[8px] font-black text-slate-700 uppercase tracking-[0.3em] px-4 mb-4">Neural Interface</p>
          {navItems.map(item => {
            const active = activeTab === item.id;
            return (
              <motion.button key={item.id}
                onClick={() => setActiveTab(item.id)}
                whileHover={{ x: 5 }} whileTap={{ scale: 0.97 }}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left relative group transition-all"
                style={{
                  background: active ? 'linear-gradient(135deg, rgba(0,245,255,0.08), rgba(0,80,255,0.05))' : 'transparent',
                  border: `1px solid ${active ? 'rgba(0,245,255,0.16)' : 'transparent'}`,
                  boxShadow: active ? '0 0 20px rgba(0,245,255,0.05)' : 'none',
                }}
              >
                {active && (
                  <motion.div layoutId="nav-pip"
                    className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-7 rounded-r-full"
                    style={{ background: '#00f5ff', boxShadow: '0 0 12px rgba(0,245,255,0.9), 0 0 30px rgba(0,245,255,0.4)' }} />
                )}

                <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-all"
                  style={{
                    background: active ? 'rgba(0,245,255,0.14)' : 'rgba(255,255,255,0.03)',
                    border: `1px solid ${active ? 'rgba(0,245,255,0.3)' : 'rgba(255,255,255,0.05)'}`,
                    boxShadow: active ? '0 0 10px rgba(0,245,255,0.2)' : 'none',
                  }}>
                  <i className={`fas ${item.icon} text-xs transition-all`}
                    style={{
                      color: active ? '#00f5ff' : '#374151',
                      filter: active ? 'drop-shadow(0 0 5px rgba(0,245,255,0.9))' : 'none'
                    }} />
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-[10px] font-black tracking-[0.12em] truncate transition-colors font-orbitron"
                    style={{ color: active ? '#00f5ff' : '#64748b' }}>
                    {item.label}
                  </p>
                  <p className="text-[8px] text-slate-700 tracking-wider uppercase">{item.sub}</p>
                </div>

                {active && (
                  <motion.div
                    animate={{ opacity: [0.3, 1, 0.3] }}
                    transition={{ duration: 2, repeat: Infinity }}
                    className="w-1 h-1 rounded-full shrink-0"
                    style={{ background: '#00f5ff', boxShadow: '0 0 4px #00f5ff' }}
                  />
                )}
              </motion.button>
            );
          })}
        </nav>

        {/* Divider */}
        <div className="mx-6 h-px" style={{ background: 'linear-gradient(90deg, transparent, rgba(0,245,255,0.1), transparent)' }} />

        {/* ── Security panel ── */}
        <div className="px-5 py-4">
          <p className="text-[8px] font-black text-slate-700 uppercase tracking-[0.3em] mb-3 px-1">Security Protocol</p>
          <div className="p-3 rounded-xl space-y-2.5"
            style={{ background: 'rgba(0,0,0,0.4)', border: '1px solid rgba(255,255,255,0.04)' }}>
            {[
              { lbl: 'ENCRYPTION', val: 'AES-256', col: '#00f5ff' },
              { lbl: 'AUTH TOKEN', val: 'JWT', col: '#6366f1' },
              { lbl: 'PRIVACY', val: 'ACTIVE', col: '#4ade80' },
            ].map(s => (
              <div key={s.lbl} className="flex justify-between items-center">
                <span className="text-[8px] font-mono text-slate-700 tracking-wider">{s.lbl}</span>
                <span className="text-[8px] font-mono font-bold" style={{ color: s.col }}>{s.val}</span>
              </div>
            ))}
            <div className="pt-1">
              <div className="w-full h-px overflow-hidden rounded-full" style={{ background: 'rgba(255,255,255,0.04)' }}>
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: '78%' }}
                  transition={{ delay: 1.2, duration: 2, ease: 'easeOut' }}
                  className="h-full"
                  style={{ background: 'linear-gradient(90deg, #00f5ff, #0060ff)', boxShadow: '0 0 8px rgba(0,245,255,0.5)' }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* ── User / Logout ── */}
        <div className="p-5 pt-3 relative" style={{ borderTop: '1px solid rgba(0,245,255,0.06)' }}>
          <div className="electric-arc" style={{ top: 0 }} />
          <div className="flex items-center gap-3 mb-3">
            <motion.div whileHover={{ scale: 1.1 }}
              className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm relative shrink-0 font-orbitron"
              style={{
                background: 'linear-gradient(135deg, rgba(0,245,255,0.2), rgba(0,80,255,0.15))',
                border: '1px solid rgba(0,245,255,0.28)', color: '#00f5ff',
                boxShadow: '0 0 15px rgba(0,245,255,0.12)'
              }}>
              {user?.name?.charAt(0).toUpperCase()}
              <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2"
                style={{ background: '#4ade80', borderColor: '#020408', boxShadow: '0 0 5px #4ade80' }} />
            </motion.div>
            <div className="overflow-hidden flex-1 min-w-0">
              <p className="text-[10px] font-black text-white truncate uppercase tracking-tight">{user?.name}</p>
              <p className="text-[8px] font-mono uppercase tracking-wider text-slate-700">Operator</p>
            </div>
          </div>
          <motion.button onClick={onLogout}
            whileHover={{ scale: 1.02, backgroundColor: 'rgba(255,0,60,0.08)', borderColor: 'rgba(255,0,60,0.22)', color: '#f87171' }}
            whileTap={{ scale: 0.97 }}
            className="w-full flex items-center justify-center gap-2 py-2.5 text-[9px] font-black uppercase tracking-[0.2em] rounded-xl font-orbitron transition-all"
            style={{ color: '#374151', background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.04)' }}>
            <i className="fas fa-power-off" />
            Terminate Session
          </motion.button>
        </div>
      </motion.aside>

      {/* ── Main content ───────────────────────────────────────────── */}
      <main className="flex-1 p-4 md:p-8 overflow-y-auto relative z-10">
        <div className="max-w-6xl mx-auto">{children}</div>
      </main>
    </div>
  );
};

export default Layout;
