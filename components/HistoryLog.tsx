
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TranslationRecord } from '../types';
import HoloCard from './HoloCard';
import GlitchText from './GlitchText';
import TypeWriter from './TypeWriter';

interface HistoryLogProps {
  history: TranslationRecord[];
  onClear: () => void;
}

const HistoryLog: React.FC<HistoryLogProps> = ({ history, onClear }) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const sorted = [...history].reverse();

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="space-y-8"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
        <div>
          <GlitchText
            text="DATA.LOGS"
            tag="h2"
            interval={6000}
            className="text-2xl font-black text-white tracking-widest uppercase mb-2 font-orbitron block"
            style={{ textShadow: '0 0 20px rgba(0,245,255,0.3)' }}
          />
          <div className="flex items-center gap-3">
            <motion.div
              animate={{ opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="w-1.5 h-1.5 rounded-full bg-cyan-400"
              style={{ boxShadow: '0 0 6px #00f5ff' }}
            />
            <p className="text-slate-500 text-[9px] font-black uppercase tracking-[0.3em]">
              Neural Interpretation Archive · {history.length} Records
            </p>
          </div>
        </div>

        <motion.button
          onClick={onClear}
          whileHover={{ scale: 1.05, backgroundColor: 'rgba(239,68,68,0.12)', borderColor: 'rgba(239,68,68,0.3)', color: '#f87171' }}
          whileTap={{ scale: 0.97 }}
          className="flex items-center gap-3 px-5 py-2.5 text-[9px] font-black uppercase tracking-[0.25em] rounded-xl transition-all font-orbitron"
          style={{
            color: '#64748b',
            background: 'rgba(0,0,0,0.3)',
            border: '1px solid rgba(255,255,255,0.06)',
          }}
        >
          <i className="fas fa-trash-can" />
          Purge Buffer
        </motion.button>
      </div>

      {/* List */}
      {sorted.length === 0 ? (
        <HoloCard depth={5} glare className="rounded-[2.5rem]">
          <div className="py-32 flex flex-col items-center relative overflow-hidden bg-black/40" style={{ borderRadius: '39px' }}>
            <div className="electric-arc top-0 absolute left-0 right-0" />
            <div className="w-20 h-20 rounded-full border border-dashed border-cyan-500/15 flex items-center justify-center mb-8 relative">
              <div className="absolute inset-0 rounded-full animate-ping border border-cyan-500/10" style={{ animationDuration: '2.5s' }} />
              <i className="fas fa-database text-3xl text-cyan-500/20" />
            </div>
            <p className="text-[10px] font-black text-slate-600 uppercase tracking-[0.4em]">Log Archive Empty</p>
            <TypeWriter
              lines={['AWAITING_TELEMETRY_STREAM', 'SYSTEM_STANDBY', 'NO_DATA_INTERCEPTED']}
              className="text-[8px] font-mono text-slate-700 uppercase tracking-widest mt-2"
              speed={40} loop pauseMs={1200}
            />
          </div>
        </HoloCard>
      ) : (
        <div className="space-y-4">
          <AnimatePresence mode="popLayout">
            {sorted.map((record, index) => {
              const date = new Date(record.timestamp);
              const timeStr = date.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
              const isHovered = hoveredId === record.id;

              return (
                <motion.div
                  key={record.id}
                  layout
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.4, delay: Math.min(index * 0.05, 0.4) }}
                  onMouseEnter={() => setHoveredId(record.id)}
                  onMouseLeave={() => setHoveredId(null)}
                >
                  <HoloCard depth={isHovered ? 10 : 0} glare={isHovered} className="rounded-2xl">
                    <div
                      className="flex items-center gap-6 px-6 py-5 relative transition-all"
                      style={{
                        background: 'rgba(4,10,22,0.85)',
                        borderRadius: '16px',
                        border: `1px solid ${isHovered ? 'rgba(0,245,255,0.15)' : 'rgba(255,255,255,0.03)'}`
                      }}
                    >
                      {/* Left glow accent */}
                      <motion.div
                        animate={{ opacity: isHovered ? 1 : 0, scaleY: isHovered ? 1 : 0.4 }}
                        className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-10 rounded-r-full"
                        style={{ background: '#00f5ff', boxShadow: '0 0 12px rgba(0,245,255,0.8)' }}
                      />

                      {/* Time */}
                      <div
                        className="w-16 h-14 rounded-xl flex flex-col items-center justify-center shrink-0 transition-all"
                        style={{
                          background: isHovered ? 'rgba(0,245,255,0.08)' : 'rgba(0,0,0,0.4)',
                          border: `1px solid ${isHovered ? 'rgba(0,245,255,0.2)' : 'rgba(255,255,255,0.04)'}`,
                        }}
                      >
                        <span
                          className="text-[10px] font-mono font-black tracking-tighter"
                          style={{ color: isHovered ? '#00f5ff' : '#475569' }}
                        >
                          {timeStr.substring(0, 5)}
                        </span>
                        <span className="text-[7px] font-mono text-slate-700 mt-0.5">{timeStr.substring(6)}</span>
                      </div>

                      {/* Gesture Token */}
                      <div className="flex-1 min-w-0">
                        <h4
                          className="text-2xl font-black text-white tracking-tight uppercase font-orbitron transition-all truncate"
                          style={{ textShadow: isHovered ? '0 0 20px rgba(0,245,255,0.4)' : 'none', color: isHovered ? '#00f5ff' : '#fff' }}
                        >
                          {record.text}
                        </h4>
                        <div className="flex items-center gap-3 mt-1">
                          <p className="text-[8px] font-mono text-slate-600 uppercase tracking-wider">
                            {date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                          </p>
                          <div className="w-1 h-1 rounded-full bg-slate-800" />
                          <p className="text-[8px] font-mono text-slate-700 uppercase tracking-widest truncate max-w-[100px]">
                            ID: {record.id.toUpperCase()}
                          </p>
                        </div>
                      </div>

                      {/* Confidence Bar */}
                      <div className="hidden sm:flex flex-col gap-1.5 w-32">
                        <div className="flex justify-between">
                          <span className="text-[8px] font-black text-slate-600 uppercase tracking-wider">DEC_STR</span>
                          <span
                            className="text-[9px] font-mono font-bold"
                            style={{ color: record.confidence > 0.8 ? '#4ade80' : record.confidence > 0.5 ? '#facc15' : '#f87171' }}
                          >
                            {Math.round(record.confidence * 100)}%
                          </span>
                        </div>
                        <div className="w-full h-1 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.05)' }}>
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${record.confidence * 100}%` }}
                            transition={{ duration: 0.8 }}
                            className="h-full rounded-full"
                            style={{
                              background: record.confidence > 0.8 ? 'linear-gradient(90deg, #4ade80, #22d3ee)' : record.confidence > 0.5 ? '#facc15' : '#f87171',
                              boxShadow: `0 0 6px ${record.confidence > 0.8 ? '#4ade80' : record.confidence > 0.5 ? '#facc15' : '#f87171'}`,
                            }}
                          />
                        </div>
                      </div>

                      {/* Action button */}
                      <motion.button
                        whileHover={{ scale: 1.1, backgroundColor: 'rgba(0,245,255,0.1)', borderColor: 'rgba(0,245,255,0.2)', color: '#00f5ff' }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => {
                          const utterance = new SpeechSynthesisUtterance(record.text);
                          utterance.lang = 'en-IN';
                          window.speechSynthesis.speak(utterance);
                        }}
                        className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-all"
                        style={{
                          background: 'rgba(0,0,0,0.4)',
                          border: '1px solid rgba(255,255,255,0.05)',
                          color: '#475569',
                        }}
                        title="Neural Voice Output"
                      >
                        <i className="fas fa-volume-high text-[11px]" />
                      </motion.button>
                    </div>
                  </HoloCard>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {/* Footer */}
      <div
        className="px-8 py-5 flex items-center justify-between rounded-2xl"
        style={{ background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.03)' }}
      >
        <p className="text-[8px] font-mono text-slate-700 uppercase tracking-widest">
          Total Entries: {history.length} // Buffer Status: Nominal // Latency: 42ms
        </p>
        <div className="flex items-center gap-2">
          <motion.div
            animate={{ opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 1.5, repeat: Infinity }}
            className="w-1.5 h-1.5 rounded-full bg-cyan-500"
            style={{ boxShadow: '0 0 4px #00f5ff' }}
          />
          <p className="text-[8px] font-mono text-cyan-500/40 uppercase tracking-widest">Neural Sync Active</p>
        </div>
      </div>
    </motion.div>
  );
};

export default HistoryLog;
