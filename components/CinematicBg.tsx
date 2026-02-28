
import React, { useEffect, useRef } from 'react';

interface Particle {
    x: number; y: number;
    vx: number; vy: number;
    size: number;
    opacity: number;
    color: string;
    pulse: number;
    pulseSpeed: number;
}

const COLORS = ['#00f5ff', '#0060ff', '#7800ff', '#00f5ff', '#0090ff'];

const CinematicBg: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const animRef = useRef<number>(0);
    const particles = useRef<Particle[]>([]);
    const mousePos = useRef({ x: 0, y: 0 });

    useEffect(() => {
        const canvas = canvasRef.current!;
        const ctx = canvas.getContext('2d')!;

        const resize = () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
        };
        resize();
        window.addEventListener('resize', resize);

        // Build particles
        const count = Math.min(Math.floor((window.innerWidth * window.innerHeight) / 14000), 90);
        particles.current = Array.from({ length: count }, () => ({
            x: Math.random() * window.innerWidth,
            y: Math.random() * window.innerHeight,
            vx: (Math.random() - 0.5) * 0.35,
            vy: (Math.random() - 0.5) * 0.35,
            size: Math.random() * 2 + 0.5,
            opacity: Math.random() * 0.5 + 0.1,
            color: COLORS[Math.floor(Math.random() * COLORS.length)],
            pulse: Math.random() * Math.PI * 2,
            pulseSpeed: 0.01 + Math.random() * 0.02,
        }));

        const onMouseMove = (e: MouseEvent) => {
            mousePos.current = { x: e.clientX, y: e.clientY };
        };
        window.addEventListener('mousemove', onMouseMove);

        let frame = 0;

        const draw = () => {
            animRef.current = requestAnimationFrame(draw);
            frame++;

            ctx.clearRect(0, 0, canvas.width, canvas.height);

            // ── Neural connection lines ──────────────────
            const maxDist = 180;
            for (let i = 0; i < particles.current.length; i++) {
                const a = particles.current[i];
                for (let j = i + 1; j < particles.current.length; j++) {
                    const b = particles.current[j];
                    const dx = a.x - b.x;
                    const dy = a.y - b.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist < maxDist) {
                        const alpha = (1 - dist / maxDist) * 0.18;
                        ctx.beginPath();
                        ctx.moveTo(a.x, a.y);
                        ctx.lineTo(b.x, b.y);
                        ctx.strokeStyle = `rgba(0, 200, 255, ${alpha})`;
                        ctx.lineWidth = 0.6;
                        ctx.stroke();
                    }
                }

                // Mouse repulsion / attraction
                const mdx = a.x - mousePos.current.x;
                const mdy = a.y - mousePos.current.y;
                const mdist = Math.sqrt(mdx * mdx + mdy * mdy);
                if (mdist < 120) {
                    const force = (120 - mdist) / 120;
                    ctx.beginPath();
                    ctx.moveTo(a.x, a.y);
                    ctx.lineTo(mousePos.current.x, mousePos.current.y);
                    ctx.strokeStyle = `rgba(0, 245, 255, ${force * 0.25})`;
                    ctx.lineWidth = 1;
                    ctx.stroke();
                }
            }

            // ── Particles ────────────────────────────────
            particles.current.forEach(p => {
                p.x += p.vx;
                p.y += p.vy;
                p.pulse += p.pulseSpeed;

                // Wrap
                if (p.x < 0) p.x = canvas.width;
                if (p.x > canvas.width) p.x = 0;
                if (p.y < 0) p.y = canvas.height;
                if (p.y > canvas.height) p.y = 0;

                // Mouse micro-nudge
                const mdx = p.x - mousePos.current.x;
                const mdy = p.y - mousePos.current.y;
                const mdist = Math.sqrt(mdx * mdx + mdy * mdy);
                if (mdist < 80) {
                    p.vx += (mdx / mdist) * 0.04;
                    p.vy += (mdy / mdist) * 0.04;
                }
                // Dampen velocity
                p.vx *= 0.98;
                p.vy *= 0.98;

                const pulseOpacity = p.opacity * (0.7 + 0.3 * Math.sin(p.pulse));
                const pulseSize = p.size * (0.9 + 0.2 * Math.sin(p.pulse));

                // Glow
                const grd = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, pulseSize * 4);
                grd.addColorStop(0, `rgba(0, 245, 255, ${pulseOpacity})`);
                grd.addColorStop(0.4, `rgba(0, 120, 255, ${pulseOpacity * 0.4})`);
                grd.addColorStop(1, 'rgba(0, 0, 0, 0)');
                ctx.beginPath();
                ctx.arc(p.x, p.y, pulseSize * 4, 0, Math.PI * 2);
                ctx.fillStyle = grd;
                ctx.fill();

                // Core dot
                ctx.beginPath();
                ctx.arc(p.x, p.y, pulseSize, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(0, 245, 255, ${pulseOpacity * 1.5})`;
                ctx.fill();
            });

            // ── Horizontal data streams every ~120 frames ──
            if (frame % 120 === 0) {
                const chars = '01αβγδεζηΨΩ∑∂∇∞≠≈⟨⟩⌘⌥FS0x'.split('');
                const x = Math.random() * canvas.width;
                const len = Math.floor(Math.random() * 6) + 3;
                for (let k = 0; k < len; k++) {
                    ctx.font = `${9 + Math.random() * 4}px "Courier New"`;
                    ctx.fillStyle = `rgba(0, 245, 255, ${Math.random() * 0.18})`;
                    ctx.fillText(chars[Math.floor(Math.random() * chars.length)], x, 20 + k * 16);
                }
            }
        };

        draw();

        return () => {
            cancelAnimationFrame(animRef.current);
            window.removeEventListener('resize', resize);
            window.removeEventListener('mousemove', onMouseMove);
        };
    }, []);

    return (
        <canvas
            ref={canvasRef}
            className="fixed inset-0 pointer-events-none"
            style={{ zIndex: 1, opacity: 0.85 }}
        />
    );
};

export default CinematicBg;
