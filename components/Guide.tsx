
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ISL_ALPHABETS, ISL_WORDS, ISL_NUMBERS } from '../constants';
import GlitchText from './GlitchText';

const Guide: React.FC = () => {
  const [filter, setFilter] = useState<'All' | 'Alphabet' | 'Common Word' | 'Number'>('All');

  const filteredItems = [...ISL_ALPHABETS, ...ISL_WORDS, ...ISL_NUMBERS].filter(item =>
    filter === 'All' || item.category === filter
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7 }}
      className="space-y-8"
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div>
          <GlitchText text="Neural Archive.dex" tag="h2" interval={5000}
            className="text-2xl font-black text-white tracking-widest uppercase font-orbitron block mb-3"
            style={{ textShadow: '0 0 20px rgba(0,245,255,0.3)' }} />
          <p className="text-[9px] text-slate-600 uppercase tracking-[0.4em] font-bold max-w-sm leading-loose">
            Standard ISL Gesture Reference Library · Neural Synthesis Codex
          </p>
          <div className="flex items-center gap-2 mt-3">
            <motion.div animate={{ opacity: [0.4, 1, 0.4] }} transition={{ duration: 2, repeat: Infinity }}
              className="w-1.5 h-1.5 rounded-full" style={{ background: '#00f5ff', boxShadow: '0 0 4px #00f5ff' }} />
            <span className="text-[8px] font-mono text-cyan-500/40 uppercase tracking-widest">
              {filteredItems.length} entries loaded
            </span>
          </div>
        </div>

        {/* Filter */}
        <div className="flex p-1 rounded-xl relative overflow-hidden shrink-0"
          style={{ background: 'rgba(0,0,0,0.5)', border: '1px solid rgba(0,245,255,0.08)' }}>
          <div className="electric-arc absolute top-0 left-0 right-0" />
          {['All', 'Alphabet', 'Common Word', 'Number'].map(cat => (
            <motion.button key={cat} onClick={() => setFilter(cat as any)}
              whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
              className="px-5 py-2 rounded-lg text-[9px] font-black uppercase tracking-[0.2em] transition-all font-orbitron"
              style={{
                background: filter === cat ? 'linear-gradient(135deg, rgba(0,245,255,0.18), rgba(0,80,255,0.14))' : 'transparent',
                border: filter === cat ? '1px solid rgba(0,245,255,0.28)' : '1px solid transparent',
                color: filter === cat ? '#00f5ff' : '#475569',
                boxShadow: filter === cat ? '0 0 16px rgba(0,245,255,0.08)' : 'none',
              }}>
              {cat}
            </motion.button>
          ))}
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 max-h-[62vh] overflow-y-auto pr-3 custom-scrollbar">
        <AnimatePresence mode="popLayout">
          {filteredItems.map((item, idx) => (
            <motion.div key={item.name} layout
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1, transition: { delay: Math.min(idx * 0.03, 0.4) } }}
              exit={{ opacity: 0, scale: 0.85 }}
              whileHover={{ y: -6, scale: 1.04 }}
              className="relative rounded-[1.5rem] p-4 group cursor-pointer overflow-hidden"
              style={{ background: 'rgba(4,10,22,0.8)', border: '1px solid rgba(0,245,255,0.06)', backdropFilter: 'blur(12px)' }}
            >
              {/* Hover glow */}
              <motion.div className="absolute inset-0 rounded-[1.5rem] pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity"
                style={{ background: 'radial-gradient(circle at 50% 30%, rgba(0,245,255,0.06) 0%, transparent 70%)' }} />

              {/* Animated top border on hover */}
              <div className="absolute top-0 left-4 right-4 h-px opacity-0 group-hover:opacity-100 transition-opacity"
                style={{ background: 'linear-gradient(90deg, transparent, rgba(0,245,255,0.5), transparent)' }} />

              {/* Corner brackets */}
              <div className="absolute top-2 left-2 w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity"
                style={{ borderTop: '1px solid rgba(0,245,255,0.5)', borderLeft: '1px solid rgba(0,245,255,0.5)' }} />
              <div className="absolute bottom-2 right-2 w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity"
                style={{ borderBottom: '1px solid rgba(0,245,255,0.5)', borderRight: '1px solid rgba(0,245,255,0.5)' }} />

              {/* Letter / icon */}
              <div className="aspect-square rounded-xl mb-4 flex items-center justify-center relative overflow-hidden"
                style={{ background: 'rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.04)' }}>
                <motion.div className="absolute inset-0" style={{ background: 'rgba(0,245,255,0.04)', opacity: 0 }}
                  whileHover={{ opacity: 1 }} />
                <motion.span
                  whileHover={{ scale: 1.15 }}
                  transition={{ type: 'spring', stiffness: 400 }}
                  className="text-3xl font-black text-white font-orbitron relative z-10"
                  style={{ textShadow: '0 0 12px rgba(0,245,255,0.3)' }}
                >
                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                  ) : item.name.length === 1 ? (
                    item.name
                  ) : (
                    <i className="fas fa-hand-spock text-xl" style={{ color: 'rgba(0,245,255,0.4)' }} />
                  )}
                </motion.span>
              </div>

              {/* Label */}
              <div className="flex items-end justify-between gap-1">
                <div className="min-w-0">
                  <p className="text-[10px] font-black text-white uppercase tracking-wider truncate">{item.name}</p>
                  <p className="text-[7px] font-mono text-slate-700 uppercase tracking-widest mt-0.5 truncate">{item.category}</p>
                </div>
                <div className="w-4 h-4 rounded flex items-center justify-center shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
                  style={{ background: 'rgba(0,245,255,0.1)' }}>
                  <i className="fas fa-plus text-[7px] text-cyan-500" />
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Footer info card */}
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}
        className="relative overflow-hidden p-8 rounded-[2rem]"
        style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.05), rgba(120,0,255,0.05))', border: '1px solid rgba(99,102,241,0.1)' }}
      >
        <div className="electric-arc" style={{ top: 0 }} />
        <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full pointer-events-none"
          style={{ background: 'rgba(99,102,241,0.12)', filter: 'blur(60px)' }} />
        <div className="relative z-10 flex flex-col md:flex-row items-center gap-8">
          <motion.div animate={{ rotate: [0, 3, -3, 0] }} transition={{ duration: 5, repeat: Infinity }}
            className="w-14 h-14 rounded-2xl flex items-center justify-center border shrink-0"
            style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)', color: '#818cf8' }}>
            <i className="fas fa-circle-info text-xl" style={{ filter: 'drop-shadow(0 0 8px rgba(99,102,241,0.8))' }} />
          </motion.div>
          <div className="flex-1 text-center md:text-left">
            <h3 className="text-sm font-black text-white mb-3 uppercase tracking-[0.2em] font-orbitron">Cultural Intelligence Protocol</h3>
            <p className="text-[10px] text-indigo-300/40 leading-loose uppercase tracking-[0.1em] max-w-3xl">
              Indian Sign Language (ISL) is a distinct morphological system with unique grammar structures, utilized by over 7 million operators across India. It is phonologically differentiated from ASL and BSL signal matrices.
            </p>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default Guide;
