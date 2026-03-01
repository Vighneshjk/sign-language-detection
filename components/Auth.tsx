
import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { loginUser, registerUser } from '../services/api';
import GlitchText from './GlitchText';
import HoloCard from './HoloCard';
import CinematicBg from './CinematicBg';

interface AuthProps {
  onLogin: (user: { name: string; email: string }) => void;
}

const Auth: React.FC<AuthProps> = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fn = (e: MouseEvent) => {
      if (!wrapRef.current) return;
      const r = wrapRef.current.getBoundingClientRect();
      setMousePos({
        x: ((e.clientX - r.left) / r.width - 0.5) * 30,
        y: ((e.clientY - r.top) / r.height - 0.5) * 30,
      });
    };
    window.addEventListener('mousemove', fn);
    return () => window.removeEventListener('mousemove', fn);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email || !password || (!isLogin && !name)) { setError('Fill in all required fields.'); return; }
    if (password.length < 8) { setError('Password must be at least 8 characters.'); return; }
    setIsLoading(true);
    try {
      if (isLogin) {
        const t = await loginUser({ username: email, password });
        localStorage.setItem('isl_token', t.access);
        localStorage.setItem('isl_refresh', t.refresh);
        onLogin({ name: email, email });
      } else {
        await registerUser({ username: email, password, email, first_name: name });
        const t = await loginUser({ username: email, password });
        localStorage.setItem('isl_token', t.access);
        localStorage.setItem('isl_refresh', t.refresh);
        onLogin({ name: name || email, email });
      }
    } catch (err: any) {
      let msg = 'Authentication failed. Check credentials.';
      try {
        const raw = err.message || '';
        if (raw.startsWith('{')) {
          const p = JSON.parse(raw);
          if (p.detail) msg = p.detail;
          else if (p.username) msg = 'A user with this email already exists.';
          else if (p.password) msg = Array.isArray(p.password) ? p.password[0] : p.password;
          else if (p.non_field_errors) msg = p.non_field_errors[0];
          else msg = Object.values(p).flat().join(' ');
        } else if (raw) msg = raw.replace('Error: ', '');
      } catch (_) { }
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      ref={wrapRef}
      className="min-h-screen w-full flex items-center justify-center relative overflow-hidden"
      style={{ background: '#020408' }}
    >
      {/* Neural canvas bg */}
      <CinematicBg />
      {/* Film grain */}
      <div className="grain-overlay" />

      {/* Parallax orbs */}
      <motion.div animate={{ x: mousePos.x * 1.8, y: mousePos.y * 1.8 }}
        transition={{ type: 'spring', stiffness: 25, damping: 18 }}
        className="absolute pointer-events-none"
        style={{
          top: '-15%', left: '-15%', width: '65%', height: '65%',
          background: 'radial-gradient(circle, rgba(0,70,255,0.12) 0%, transparent 70%)', filter: 'blur(90px)'
        }} />
      <motion.div animate={{ x: -mousePos.x * 1.4, y: -mousePos.y * 1.4 }}
        transition={{ type: 'spring', stiffness: 18, damping: 14 }}
        className="absolute pointer-events-none"
        style={{
          bottom: '-15%', right: '-15%', width: '75%', height: '75%',
          background: 'radial-gradient(circle, rgba(0,245,255,0.07) 0%, transparent 70%)', filter: 'blur(110px)'
        }} />
      <motion.div animate={{ x: mousePos.x * 0.9, y: mousePos.y * 0.9 }}
        className="absolute pointer-events-none"
        style={{
          top: '40%', left: '20%', width: '30%', height: '30%',
          background: 'radial-gradient(circle, rgba(120,0,255,0.06) 0%, transparent 70%)', filter: 'blur(60px)'
        }} />

      {/* Content */}
      <motion.div
        initial={{ opacity: 0, y: 40, scale: 0.94 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        className="max-w-md w-full relative z-10 px-5"
      >
        {/* Brand */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="text-center mb-10"
        >
          {/* Spinning holographic emblem */}
          <div className="relative inline-block mb-6 float">
            <motion.div animate={{ rotate: 360 }} transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}
              className="absolute inset-0 rounded-full"
              style={{ background: 'conic-gradient(from 0deg, transparent 65%, rgba(0,245,255,0.7) 78%, rgba(120,0,255,0.5) 88%, transparent)' }} />
            <motion.div animate={{ rotate: -360 }} transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
              className="absolute inset-[-6px] rounded-full"
              style={{ background: 'conic-gradient(from 90deg, transparent 65%, rgba(0,96,255,0.4) 78%, transparent)' }} />
            <div className="relative w-24 h-24 rounded-full flex items-center justify-center"
              style={{
                background: 'rgba(2,6,14,0.92)', border: '1px solid rgba(0,245,255,0.25)',
                boxShadow: '0 0 40px rgba(0,245,255,0.2), inset 0 0 20px rgba(0,245,255,0.04)'
              }}>
              <motion.i animate={{ scale: [1, 1.1, 1] }} transition={{ duration: 3, repeat: Infinity }}
                className="fas fa-hand-spock text-4xl"
                style={{ color: '#00f5ff', filter: 'drop-shadow(0 0 14px rgba(0,245,255,1)) drop-shadow(0 0 30px rgba(0,245,255,0.5))' }} />
            </div>
          </div>

          <GlitchText
            text="SIGN.TALKER"
            tag="h1"
            interval={4000}
            className="text-4xl font-black uppercase tracking-[0.4em] text-white font-orbitron block mb-2"
            style={{ textShadow: '0 0 30px rgba(0,245,255,0.55), 0 0 80px rgba(0,245,255,0.20)' }}
          />
          <p className="text-[9px] font-mono uppercase tracking-[0.45em]" style={{ color: 'rgba(0,245,255,0.4)' }}>
            Neural Sign Language Interface
          </p>
          <div className="flex items-center justify-center gap-2 mt-3">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" style={{ boxShadow: '0 0 5px #4ade80' }} />
            <span className="text-[8px] font-mono uppercase tracking-widest" style={{ color: 'rgba(0,245,255,0.35)' }}>
              System Online · v4.2.0
            </span>
          </div>
        </motion.div>

        {/* HoloCard auth form */}
        <HoloCard depth={10} glare borderGlow className="rounded-[26px]">
          <div className="p-8" style={{ background: 'rgba(4,10,22,0.88)', borderRadius: '25px' }}>

            {/* Electric arc at top */}
            <div className="electric-arc -mx-8 -mt-8 mb-8" style={{ position: 'relative', top: 0 }} />

            {/* Tab switcher */}
            <div className="flex p-1 rounded-xl mb-8 relative overflow-hidden"
              style={{ background: 'rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.04)' }}>
              <motion.div
                layoutId="auth-tab"
                className="absolute top-1 bottom-1 rounded-lg"
                style={{
                  left: isLogin ? '4px' : '50%',
                  right: isLogin ? '50%' : '4px',
                  background: 'linear-gradient(135deg, rgba(0,245,255,0.20), rgba(0,80,255,0.18))',
                  border: '1px solid rgba(0,245,255,0.28)',
                  boxShadow: '0 0 16px rgba(0,245,255,0.12)',
                }}
                transition={{ type: 'spring', stiffness: 450, damping: 38 }}
              />
              {['Login', 'Sign Up'].map((lbl, i) => (
                <button key={lbl} onClick={() => { setIsLogin(i === 0); setError(''); }}
                  className="flex-1 py-2.5 text-[10px] font-black uppercase tracking-[0.2em] relative z-10 transition-all"
                  style={{ color: (isLogin && i === 0) || (!isLogin && i === 1) ? '#00f5ff' : '#475569' }}>
                  {lbl}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <AnimatePresence>
                {!isLogin && (
                  <motion.div key="name"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.3 }}>
                    <CyberInput icon="fa-user" type="text" value={name} onChange={setName} placeholder="Full Name" />
                  </motion.div>
                )}
              </AnimatePresence>
              <CyberInput icon="fa-envelope" type="email" value={email} onChange={setEmail} placeholder="Email Address" />
              <div className="relative">
                <CyberInput icon="fa-lock" type={showPass ? 'text' : 'password'} value={password} onChange={setPassword} placeholder="Password (min. 8 chars)" />
                <button type="button" onClick={() => setShowPass(p => !p)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-600 hover:text-cyan-400 transition-colors text-xs z-10">
                  <i className={`fas ${showPass ? 'fa-eye-slash' : 'fa-eye'}`} />
                </button>
              </div>

              <AnimatePresence>
                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="flex items-start gap-3 p-3.5 rounded-xl text-[10px] font-medium"
                    style={{ background: 'rgba(255,0,60,0.07)', border: '1px solid rgba(255,0,60,0.22)', color: '#fca5a5' }}
                  >
                    <i className="fas fa-triangle-exclamation mt-0.5 text-red-400 shrink-0" />
                    <span>{error}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              <motion.button
                type="submit"
                disabled={isLoading}
                whileHover={{ scale: 1.03, boxShadow: '0 0 40px rgba(0,245,255,0.3), 0 12px 40px rgba(0,80,255,0.2)' }}
                whileTap={{ scale: 0.97 }}
                className="w-full py-4 rounded-xl font-black uppercase tracking-[0.2em] text-[10px] relative overflow-hidden font-orbitron flex items-center justify-center gap-3"
                style={{
                  background: 'linear-gradient(135deg, rgba(0,245,255,0.92), rgba(0,80,255,0.92))',
                  color: '#020408',
                  boxShadow: '0 0 20px rgba(0,245,255,0.22), 0 8px 30px rgba(0,80,255,0.15)',
                }}
              >
                {isLoading ? (
                  <>
                    <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                      className="w-4 h-4 border-2 border-black/20 border-t-black/80 rounded-full" />
                    Authenticating...
                  </>
                ) : (
                  <>
                    <i className="fas fa-bolt" />
                    {isLogin ? 'Access System' : 'Initialize Account'}
                  </>
                )}
              </motion.button>
            </form>

            <p className="text-center text-[9px] text-slate-700 mt-6 font-mono uppercase tracking-widest">
              {isLogin ? 'No account? ' : 'Have account? '}
              <button onClick={() => { setIsLogin(!isLogin); setError(''); }}
                className="text-cyan-700 hover:text-cyan-400 transition-colors underline">
                {isLogin ? 'Register' : 'Login'}
              </button>
            </p>
          </div>
        </HoloCard>

        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }}
          className="text-center text-[8px] text-slate-800 mt-6 font-mono uppercase tracking-widest">
          AES-256 · JWT · SignTalker v4.2.0 · Neural Engine Active
        </motion.p>
      </motion.div>
    </div>
  );
};

/* ── Cyber Input ─────────────────────────────────────────────────── */
const CyberInput: React.FC<{
  icon: string; type: string; value: string;
  onChange: (v: string) => void; placeholder: string;
}> = ({ icon, type, value, onChange, placeholder }) => {
  const [focused, setFocused] = useState(false);
  return (
    <motion.div
      animate={{ borderColor: focused ? 'rgba(0,245,255,0.45)' : 'rgba(255,255,255,0.05)' }}
      className="relative rounded-xl overflow-hidden transition-all"
      style={{
        background: 'rgba(0,0,0,0.35)',
        border: `1px solid ${focused ? 'rgba(0,245,255,0.42)' : 'rgba(255,255,255,0.05)'}`,
        boxShadow: focused ? '0 0 25px rgba(0,245,255,0.08), inset 0 0 10px rgba(0,245,255,0.03)' : 'none',
      }}
    >
      {focused && <div className="electric-arc absolute left-0 right-0 top-0" />}
      <i className={`fas ${icon} absolute left-4 top-1/2 -translate-y-1/2 text-xs transition-colors duration-300`}
        style={{ color: focused ? '#00f5ff' : '#374151', filter: focused ? 'drop-shadow(0 0 5px rgba(0,245,255,0.8))' : 'none' }} />
      <input
        type={type} value={value}
        onChange={e => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className="w-full py-3.5 pl-11 pr-4 bg-transparent text-white placeholder:text-slate-700 outline-none text-sm"
        placeholder={placeholder}
      />
    </motion.div>
  );
};

export default Auth;
