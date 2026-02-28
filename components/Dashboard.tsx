
import React, { useMemo, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { TranslationRecord } from '../types';
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';
import HoloCard from './HoloCard';

interface DashboardProps { history: TranslationRecord[]; }

/* ── Animated number counter ─────────────────────────────────────── */
const Counter: React.FC<{ target: number; duration?: number; suffix?: string; className?: string }> = ({
  target, duration = 1400, suffix = '', className = '',
}) => {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    let start: number | null = null;
    const step = (ts: number) => {
      if (!start) start = ts;
      const progress = Math.min((ts - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      if (ref.current) ref.current.textContent = String(Math.round(eased * target)) + suffix;
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [target, duration, suffix]);
  return <span ref={ref} className={className}>0{suffix}</span>;
};

const COLORS = ['#00f5ff', '#6366f1', '#a855f7', '#ec4899', '#f43f5e'];

const stagger = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.12 } },
};
const item = {
  hidden: { opacity: 0, y: 24, scale: 0.96 },
  show: { opacity: 1, y: 0, scale: 1.00 },
};

const Dashboard: React.FC<DashboardProps> = ({ history }) => {
  const stats = useMemo(() => {
    const counts: Record<string, number> = {};
    history.forEach(r => { counts[r.text] = (counts[r.text] || 0) + 1; });
    const chartData = Object.entries(counts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count).slice(0, 5);
    const avgConfidence = history.length > 0
      ? history.reduce((a, c) => a + c.confidence, 0) / history.length : 0;
    return { chartData, avgConfidence, total: history.length };
  }, [history]);

  const statCards = [
    { label: 'Neural Computations', val: stats.total, valStr: stats.total.toString(), sub: 'TELEMETRY DATA', icon: 'fa-brain', color: '#00f5ff', glow: 'rgba(0,245,255,0.35)', isNum: true, suffix: '' },
    { label: 'Recognition Precision', val: stats.avgConfidence * 100, valStr: `${Math.round(stats.avgConfidence * 100)}%`, sub: 'MODEL ACCURACY', icon: 'fa-bullseye', color: '#6366f1', glow: 'rgba(99,102,241,0.35)', isNum: true, suffix: '%' },
    { label: 'Top Gesture Token', val: 0, valStr: stats.chartData[0]?.name || 'N/A', sub: 'DOMINANT SEMANTIC', icon: 'fa-crown', color: '#a855f7', glow: 'rgba(168,85,247,0.35)', isNum: false, suffix: '' },
  ];

  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-10">

      {/* ── Stat Cards ────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {statCards.map((s, i) => (
          <motion.div key={i} variants={item}>
            <HoloCard depth={8} glare className="rounded-[2rem]">
              <div className="p-8 relative overflow-hidden" style={{ background: 'rgba(4,10,22,0.88)', borderRadius: '31px', minHeight: '160px' }}>
                {/* Backdrop glow */}
                <div className="absolute -top-8 -right-8 w-32 h-32 rounded-full pointer-events-none"
                  style={{ background: s.glow, filter: 'blur(50px)', opacity: 0.12 }} />

                <div className="flex justify-between items-start mb-5 relative z-10">
                  <div>
                    <p className="text-[8px] font-black text-slate-600 uppercase tracking-[0.3em] font-orbitron">{s.sub}</p>
                    <p className="text-xs text-slate-500 mt-1 font-medium">{s.label}</p>
                  </div>
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                    style={{ background: `${s.color}18`, border: `1px solid ${s.color}30` }}>
                    <i className={`fas ${s.icon} text-xs`} style={{ color: s.color, filter: `drop-shadow(0 0 4px ${s.color})` }} />
                  </div>
                </div>

                <div className="relative z-10">
                  {s.isNum ? (
                    <Counter target={Math.round(s.val)} suffix={s.suffix}
                      className="text-4xl font-black font-orbitron"
                      style={{ color: s.color, textShadow: `0 0 20px ${s.glow}` } as any}
                      duration={1200} />
                  ) : (
                    <p className="text-4xl font-black font-orbitron tracking-tighter" style={{ color: s.color, textShadow: `0 0 20px ${s.glow}` }}>
                      {s.valStr}
                    </p>
                  )}
                  <div className="mt-4 w-full h-px overflow-hidden rounded-full" style={{ background: 'rgba(255,255,255,0.04)' }}>
                    <motion.div initial={{ width: 0 }} animate={{ width: '72%' }}
                      transition={{ duration: 1.5, delay: i * 0.15, ease: 'easeOut' }}
                      className="h-full" style={{ background: s.color, opacity: 0.25, boxShadow: `0 0 6px ${s.color}` }} />
                  </div>
                </div>
              </div>
            </HoloCard>
          </motion.div>
        ))}
      </div>

      {/* ── Charts ────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

        {/* Bar chart */}
        <motion.div variants={item} className="relative group">
          <HoloCard depth={6} glare className="rounded-[2.5rem]">
            <div className="p-8" style={{ background: 'rgba(4,10,22,0.88)', borderRadius: '39px' }}>
              <div className="electric-arc -mx-8 -mt-8 mb-8 relative top-0" />
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h3 className="text-[10px] font-black text-white uppercase tracking-[0.3em] font-orbitron">Frequency Distribution</h3>
                  <p className="text-[8px] text-slate-700 mt-1 font-mono">gesture · occurrence · heatmap</p>
                </div>
                <div className="flex gap-1.5">
                  {[0, 1, 2].map(i => (
                    <motion.div key={i} animate={{ opacity: [0.3, 1, 0.3] }}
                      transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.3 }}
                      className="w-1 h-1 rounded-full" style={{ background: '#00f5ff' }} />
                  ))}
                </div>
              </div>
              <div className="h-64">
                {stats.chartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats.chartData} margin={{ top: 0, right: 0, left: -22, bottom: 0 }}>
                      <XAxis dataKey="name" axisLine={false} tickLine={false}
                        tick={{ fill: '#374151', fontSize: 9, fontWeight: 'bold', fontFamily: 'Rajdhani' }} />
                      <Tooltip cursor={{ fill: 'rgba(0,245,255,0.03)' }}
                        contentStyle={{
                          backgroundColor: 'rgba(2,4,8,0.95)', border: '1px solid rgba(0,245,255,0.18)',
                          borderRadius: '12px', fontSize: '10px', backdropFilter: 'blur(12px)', fontFamily: 'Rajdhani', color: '#fff'
                        }}
                        itemStyle={{ color: '#00f5ff' }} />
                      <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                        {stats.chartData.map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} fillOpacity={0.55} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center opacity-20">
                    <p className="text-[9px] font-mono text-slate-600 uppercase tracking-widest">no_data_stream</p>
                  </div>
                )}
              </div>
            </div>
          </HoloCard>
        </motion.div>

        {/* Pie chart */}
        <motion.div variants={item}>
          <HoloCard depth={6} glare className="rounded-[2.5rem]">
            <div className="p-8" style={{ background: 'rgba(4,10,22,0.88)', borderRadius: '39px' }}>
              <div className="electric-arc -mx-8 -mt-8 mb-8 relative top-0" />
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h3 className="text-[10px] font-black text-white uppercase tracking-[0.3em] font-orbitron">Semantic Payload</h3>
                  <p className="text-[8px] text-slate-700 mt-1 font-mono">gesture · distribution · diversity</p>
                </div>
              </div>
              <div className="h-64 flex items-center justify-center relative">
                {history.length > 0 ? (
                  <>
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <div className="text-center">
                        <p className="text-[7px] font-black text-slate-700 uppercase tracking-[0.2em] font-orbitron">Samples</p>
                        <Counter target={stats.total}
                          className="text-3xl font-black font-orbitron text-white"
                          duration={1200} />
                      </div>
                    </div>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={stats.chartData} cx="50%" cy="50%"
                          innerRadius={70} outerRadius={100} paddingAngle={6} dataKey="count" stroke="none">
                          {stats.chartData.map((_, i) => (
                            <Cell key={i} fill={COLORS[i % COLORS.length]} fillOpacity={0.45} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{
                          backgroundColor: 'rgba(2,4,8,0.95)', border: '1px solid rgba(168,85,247,0.2)',
                          borderRadius: '12px', backdropFilter: 'blur(12px)'
                        }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </>
                ) : (
                  <div className="opacity-20 text-center">
                    <div className="w-14 h-14 rounded-full border border-dashed border-white/10 mx-auto mb-4 flex items-center justify-center">
                      <i className="fas fa-ghost text-2xl text-slate-700" />
                    </div>
                    <p className="text-[9px] font-mono text-slate-700 uppercase tracking-widest">insufficient_data</p>
                  </div>
                )}
              </div>
            </div>
          </HoloCard>
        </motion.div>
      </div>

      {/* ── System efficiency footer ──────────────────────────────── */}
      <motion.div variants={item}>
        <div className="p-8 rounded-[2rem] relative overflow-hidden"
          style={{ background: 'rgba(4,10,22,0.7)', border: '1px solid rgba(0,245,255,0.08)' }}>
          <div className="electric-arc" style={{ top: 0 }} />
          <div className="flex flex-col md:flex-row gap-6 items-center relative z-10">
            <motion.div animate={{ rotate: [0, 5, -5, 0] }} transition={{ duration: 4, repeat: Infinity }}
              className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0"
              style={{ background: 'rgba(0,245,255,0.06)', border: '1px solid rgba(0,245,255,0.12)' }}>
              <i className="fas fa-microchip text-2xl" style={{ color: '#00f5ff', filter: 'drop-shadow(0 0 8px rgba(0,245,255,0.8))' }} />
            </motion.div>
            <div className="flex-1 text-center md:text-left">
              <h4 className="text-sm font-black text-white uppercase tracking-widest font-orbitron mb-2">Model Efficiency Index</h4>
              <p className="text-[10px] text-slate-600 leading-loose uppercase tracking-widest max-w-2xl">
                Neural engine operating at optimal thermal capacity · {stats.chartData.length} active gesture classes · inference latency nominal
              </p>
            </div>
            <div className="flex gap-3 shrink-0">
              {[
                { l: 'STATUS', v: 'NOMINAL', c: '#4ade80' },
                { l: 'UPTIME', v: '99.9%', c: '#00f5ff' },
                { l: 'MODEL', v: 'CNN_v2', c: '#a855f7' },
              ].map(s => (
                <div key={s.l} className="px-4 py-3 rounded-xl text-center"
                  style={{ background: 'rgba(0,0,0,0.4)', border: '1px solid rgba(255,255,255,0.04)' }}>
                  <p className="text-[7px] font-black text-slate-700 uppercase tracking-widest mb-1 font-orbitron">{s.l}</p>
                  <p className="text-[10px] font-mono font-bold" style={{ color: s.c }}>{s.v}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default Dashboard;
