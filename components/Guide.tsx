
import React, { useState, useRef } from 'react';
import { motion, AnimatePresence, useScroll, useTransform, useMotionValue, useSpring } from 'framer-motion';
import { ISL_ALPHABETS, ISL_WORDS, ISL_NUMBERS } from '../constants';
import GlitchText from './GlitchText';
import HoloCard from './HoloCard';

/* ── 3D Tilting Inventory Item ───────────────────────────────────── */
const GuideItem: React.FC<{ item: any; idx: number; onClick: (item: any) => void }> = ({ item, idx, onClick }) => {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 30, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1, transition: { delay: Math.min(idx * 0.02, 0.4), ease: [0.16, 1, 0.3, 1] } }}
      exit={{ opacity: 0, scale: 0.9 }}
      whileHover={{ y: -8 }}
      className="group"
      onClick={() => onClick(item)}
    >
      <HoloCard depth={14} glare borderGlow className="rounded-[2rem] overflow-hidden">
        <div className="p-5 flex flex-col items-center">
          {/* Visual Container */}
          <div className="w-full aspect-square rounded-2xl mb-5 flex items-center justify-center relative overflow-hidden bg-black/40 border border-white/5">
            <motion.div
              className="absolute inset-0 bg-cyan-500/5 opacity-0 group-hover:opacity-100 transition-opacity"
            />

            <motion.span
              whileHover={{ scale: 1.15, rotate: [0, -2, 2, 0] }}
              className="text-4xl font-black text-white font-orbitron relative z-10"
              style={{ textShadow: '0 0 15px rgba(0,245,255,0.4)' }}
            >
              {item.imageUrl ? (
                <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
              ) : item.name.length === 1 ? (
                item.name
              ) : (
                <i className="fas fa-hand-spock text-2xl text-cyan-500/50" />
              )}
            </motion.span>

            {/* Scanning line for items */}
            <motion.div
              animate={{ top: ['-10%', '110%'] }}
              transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
              className="absolute left-0 right-0 h-px bg-cyan-400/20 shadow-[0_0_10px_rgba(0,245,255,0.3)] pointer-events-none"
            />
          </div>

          {/* Identity */}
          <div className="w-full text-center">
            <p className="text-[10px] font-black text-white uppercase tracking-wider mb-1 line-clamp-1">{item.name}</p>
            <div className="flex items-center justify-center gap-1.5">
              <span className="w-1 h-1 rounded-full bg-cyan-500/40" />
              <p className="text-[7px] font-mono text-slate-500 uppercase tracking-widest truncate">{item.category}</p>
            </div>
          </div>
        </div>
      </HoloCard>
    </motion.div>
  );
};

/* ── Immersive Lightbox Modal ────────────────────────────────────── */
const Lightbox: React.FC<{ item: any; onClose: () => void }> = ({ item, onClose }) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center p-6 md:p-12 backdrop-blur-3xl bg-black/80"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.8, y: 40, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.8, y: 40, opacity: 0 }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="max-w-4xl w-full aspect-video md:aspect-[21/9] rounded-[3rem] overflow-hidden relative border border-white/10 shadow-2xl"
        style={{ background: '#020408' }}
        onClick={e => e.stopPropagation()}
      >
        <div className="absolute inset-0 opacity-20 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]" />

        <div className="relative h-full flex flex-col md:flex-row items-center p-8 md:p-16 gap-12">
          {/* Big Visual */}
          <div className="w-48 h-48 md:w-64 md:h-64 shrink-0 rounded-[2.5rem] flex items-center justify-center bg-black border border-cyan-500/20 shadow-[0_0_50px_rgba(0,245,255,0.1)] relative group">
            <div className="absolute inset-0 rounded-[inherit] overflow-hidden">
              <motion.div animate={{ rotate: 360 }} transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
                className="absolute -inset-2 opacity-30"
                style={{ background: 'conic-gradient(from 0deg, transparent 60%, #00f5ff 80%, transparent)' }} />
            </div>
            <span className="text-8xl md:text-9xl font-black text-white font-orbitron relative z-10"
              style={{ textShadow: '0 0 40px rgba(0,245,255,0.6)' }}>
              {item.name.length === 1 ? item.name : <i className="fas fa-hand-spock" />}
            </span>
          </div>

          {/* Info */}
          <div className="flex-1 text-center md:text-left">
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}>
              <div className="flex items-center justify-center md:justify-start gap-4 mb-4">
                <span className="px-3 py-1 rounded-full text-[8px] font-black bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 uppercase tracking-[0.2em]">
                  {item.category} Matrix
                </span>
                <span className="text-[8px] font-mono text-slate-600">ID: SGN-00{item.name.charCodeAt(0)}</span>
              </div>
              <h2 className="text-6xl font-black text-white uppercase tracking-tighter font-orbitron mb-6">
                {item.name}
              </h2>
              <p className="text-sm md:text-lg text-slate-400 leading-relaxed font-light mb-8 max-w-xl">
                Real-time neural interpretation for the {item.category === 'Alphabet' ? 'phonetic' : item.category === 'Number' ? 'numerical' : 'lexical'} token "{item.name}".
                High-fidelity sign detection active across 21 skeletal keypoints.
              </p>

              <div className="flex flex-wrap justify-center md:justify-start gap-3">
                <button onClick={onClose} className="px-10 py-4 rounded-2xl bg-white text-black font-black uppercase tracking-widest text-[10px] hover:scale-105 transition-transform active:scale-95">
                  Dismiss Unit
                </button>
                <div className="px-6 py-4 rounded-2xl border border-white/10 text-white/40 font-black uppercase tracking-widest text-[10px]">
                  Neural Cache Ready
                </div>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Close Button */}
        <button onClick={onClose} className="absolute top-8 right-8 w-12 h-12 rounded-full flex items-center justify-center bg-white/5 border border-white/10 text-white hover:bg-red-500/20 hover:border-red-500/40 transition-all">
          <i className="fas fa-times" />
        </button>
      </motion.div>
    </motion.div>
  );
};

const Guide: React.FC = () => {
  const [filter, setFilter] = useState<'All' | 'Alphabet' | 'Common Word' | 'Number'>('All');
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"]
  });

  const heroScale = useTransform(scrollYProgress, [0, 0.2], [1, 1.1]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.2], [1, 0]);
  const contentY = useTransform(scrollYProgress, [0, 0.2], [40, 0]);

  const filteredItems = [...ISL_ALPHABETS, ...ISL_WORDS, ...ISL_NUMBERS].filter(item =>
    filter === 'All' || item.category === filter
  );

  return (
    <div ref={containerRef} className="relative min-h-[150vh] -mt-10 md:-mt-20">
      <AnimatePresence>
        {selectedItem && <Lightbox item={selectedItem} onClose={() => setSelectedItem(null)} />}
      </AnimatePresence>

      {/* ── Immersive Parallax Hero ─────────────────────────────────── */}
      <motion.section
        style={{ scale: heroScale, opacity: heroOpacity }}
        className="sticky top-0 h-screen w-full flex flex-col items-center justify-center z-0 pointer-events-none"
      >
        <div className="text-center px-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.9, filter: 'blur(10px)' }}
            animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
            transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
          >
            <GlitchText text="Neural.Archive" tag="h1"
              className="text-5xl md:text-8xl font-black text-white uppercase tracking-tighter font-orbitron mb-0 leading-none"
              style={{ textShadow: '0 0 50px rgba(0,245,255,0.4)' }}
            />
          </motion.div>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 1 }}
            className="text-[9px] md:text-xs font-mono text-cyan-500/60 uppercase tracking-[0.4em] mt-8"
          >
            Decoding the Language of Hands · Scroll to Explore
          </motion.p>
        </div>

        {/* Ambient Zoom Elements */}
        <motion.div
          animate={{ scale: [1, 1.2, 1], opacity: [0.1, 0.3, 0.1] }}
          transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'radial-gradient(circle at 50% 50%, #00f5ff 0%, transparent 60%)',
            filter: 'blur(120px)'
          }}
        />
      </motion.section>

      {/* ── Main Catalog Content ────────────────────────────────────── */}
      <motion.div
        style={{ y: contentY }}
        className="relative z-20 bg-[#020408]/60 backdrop-blur-2xl rounded-t-[5rem] border-t border-white/5 px-6 md:px-12 py-24 shadow-[0_-30px_100px_rgba(0,0,0,0.9)]"
      >
        {/* Controls */}
        <div className="flex flex-col md:flex-row justify-between items-center gap-10 mb-20 max-w-7xl mx-auto">
          <div className="text-center md:text-left">
            <h2 className="text-3xl font-black text-white uppercase tracking-widest font-orbitron mb-2">Lexicon Database</h2>
            <p className="text-[9px] font-mono text-slate-600 uppercase tracking-widest leading-loose">
              Synthesizing ISL Gestures into Neural Tokens · {filteredItems.length} Entities Online
            </p>
          </div>

          <div className="flex flex-wrap justify-center p-1.5 rounded-2xl bg-black/50 border border-white/5" style={{ backdropFilter: 'blur(20px)' }}>
            {['All', 'Alphabet', 'Common Word', 'Number'].map(cat => (
              <button key={cat} onClick={() => setFilter(cat as any)}
                className={`px-8 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all font-orbitron ${filter === cat ? 'bg-white text-black shadow-lg shadow-white/10' : 'text-slate-600 hover:text-white'
                  }`}>
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* The Grid with 3D Interaction */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-6 md:gap-8 max-w-7xl mx-auto">
          <AnimatePresence mode="popLayout">
            {filteredItems.map((item, idx) => (
              <GuideItem key={item.name} item={item} idx={idx} onClick={setSelectedItem} />
            ))}
          </AnimatePresence>
        </div>

        {/* Immersive Detail Section (Storytelling) */}
        <div className="mt-40 max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 gap-20 items-center">
            <motion.div
              whileInView={{ opacity: 1, x: 0 }}
              initial={{ opacity: 0, x: -50 }}
              transition={{ duration: 1 }}
              className="relative rounded-[3rem] aspect-square overflow-hidden border border-cyan-500/20 group"
            >
              <img
                src="https://images.unsplash.com/photo-1516733725897-1aa73b87c8e8?q=80&w=2070&auto=format&fit=crop"
                className="w-full h-full object-cover grayscale opacity-50 group-hover:grayscale-0 group-hover:opacity-100 transition-all duration-1000 scale-110 group-hover:scale-100"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#020408] to-transparent" />
              <div className="absolute inset-0 flex items-center justify-center">
                <motion.i
                  animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }}
                  transition={{ duration: 4, repeat: Infinity }}
                  className="fas fa-brain text-7xl text-cyan-400/20"
                />
              </div>
            </motion.div>

            <div className="space-y-10">
              <span className="px-5 py-2 rounded-full text-[9px] font-black uppercase bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 tracking-[0.3em]">
                Mission Protocol
              </span>
              <h2 className="text-3xl md:text-5xl font-black text-white uppercase tracking-tight leading-tight font-orbitron">
                Bridging the <span style={{ color: '#00f5ff' }}>Silence</span> with Neural Light.
              </h2>
              <p className="text-lg text-slate-400 font-light leading-relaxed">
                SignTalker is more than a tool—it's a vision to eliminate communication barriers. By utilizing advanced skeletal tracking and deep neural networks, we translate Indian Sign Language into crystal-clear synthesized voice and text, in real-time.
              </p>

              <div className="grid grid-cols-2 gap-8">
                <div>
                  <h4 className="text-white font-black uppercase tracking-widest text-[10px] mb-2">Precision</h4>
                  <p className="text-xs text-slate-500 font-mono">98.4% Acc across 25 signs</p>
                </div>
                <div>
                  <h4 className="text-white font-black uppercase tracking-widest text-[10px] mb-2">Latency</h4>
                  <p className="text-xs text-slate-500 font-mono">&lt; 150ms Interface lag</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom spacer */}
        <div className="h-40" />
      </motion.div>
    </div>
  );
};

export default Guide;
