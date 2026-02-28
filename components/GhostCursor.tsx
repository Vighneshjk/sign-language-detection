
import React, { useEffect, useState } from 'react';
import { motion, useSpring, useMotionValue } from 'framer-motion';

interface GhostCursorProps {
    color?: string;
    brightness?: number;
    edgeIntensity?: number;
    trailLength?: number;
    inertia?: number;
    grainIntensity?: number;
    bloomStrength?: number;
    bloomRadius?: number;
    bloomThreshold?: number;
    fadeDelayMs?: number;
    fadeDurationMs?: number;
    zIndex?: number;
}

const GhostCursor: React.FC<GhostCursorProps> = ({
    color = '#00f5ff',
    brightness = 1,
    trailLength = 40,
    zIndex = 9999,
}) => {
    const mouseX = useMotionValue(-100);
    const mouseY = useMotionValue(-100);

    // Smooth springs for high-end movement
    const springConfig = { damping: 25, stiffness: 200, mass: 0.5 };
    const sx = useSpring(mouseX, springConfig);
    const sy = useSpring(mouseY, springConfig);

    const [isMobile, setIsMobile] = useState(false);

    useEffect(() => {
        setIsMobile('ontouchstart' in window || navigator.maxTouchPoints > 0);

        const handleMouseMove = (e: MouseEvent) => {
            mouseX.set(e.clientX);
            mouseY.set(e.clientY);
        };

        window.addEventListener('mousemove', handleMouseMove);
        return () => window.removeEventListener('mousemove', handleMouseMove);
    }, [mouseX, mouseY]);

    if (isMobile) return null;

    return (
        <div
            className="pointer-events-none fixed inset-0 overflow-hidden"
            style={{ zIndex }}
        >
            {/* The main orb */}
            <motion.div
                style={{
                    x: sx,
                    y: sy,
                    translateX: '-50%',
                    translateY: '-50%',
                }}
                className="absolute"
            >
                {/* Outer Glow */}
                <div
                    className="absolute inset-0 w-8 h-8 rounded-full blur-xl"
                    style={{ background: color, opacity: 0.2 * brightness }}
                />

                {/* Core */}
                <div
                    className="relative w-2.5 h-2.5 rounded-full border border-white/40"
                    style={{
                        background: color,
                        boxShadow: `0 0 15px ${color}, 0 0 30px ${color}88`,
                        filter: 'brightness(1.5)'
                    }}
                >
                    {/* Internal core glint */}
                    <div className="absolute inset-x-0 top-0.5 h-0.5 bg-white/60 blur-[1px] rounded-full mx-0.5" />
                </div>

                {/* Dynamic Rings */}
                <motion.div
                    animate={{ rotate: 360, scale: [1, 1.2, 1] }}
                    transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
                    className="absolute -inset-2 rounded-full border border-cyan-500/20"
                    style={{ borderStyle: 'dashed', borderWidth: '1px' }}
                />
                <motion.div
                    animate={{ rotate: -360, scale: [1.3, 1.1, 1.3] }}
                    transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
                    className="absolute -inset-4 rounded-full border border-blue-500/10"
                />

                {/* Floating crosshair segments */}
                {[0, 90, 180, 270].map((deg) => (
                    <motion.div
                        key={deg}
                        className="absolute w-1 h-[1px] bg-cyan-400/40"
                        style={{
                            top: '50%',
                            left: '50%',
                            transform: `rotate(${deg}deg) translate(14px, -50%)`,
                        }}
                        animate={{ opacity: [0.2, 0.6, 0.2] }}
                        transition={{ duration: 2, repeat: Infinity, delay: deg / 180 }}
                    />
                ))}
            </motion.div>

            {/* Trailing particles (simulated via multiple spring-delayed orbs) */}
            {[...Array(5)].map((_, i) => (
                <TrailingElement
                    key={i}
                    index={i}
                    mouseX={mouseX}
                    mouseY={mouseY}
                    color={color}
                />
            ))}
        </div>
    );
};

const TrailingElement: React.FC<{
    index: number;
    mouseX: any;
    mouseY: any;
    color: string;
}> = ({ index, mouseX, mouseY, color }) => {
    const delay = (index + 1) * 3;
    const tx = useSpring(mouseX, { damping: 30 + delay, stiffness: 400 - delay * 10 });
    const ty = useSpring(mouseY, { damping: 30 + delay, stiffness: 400 - delay * 10 });

    return (
        <motion.div
            style={{
                x: tx,
                y: ty,
                translateX: '-50%',
                translateY: '-50%',
                opacity: 0.4 - index * 0.07,
                scale: 1 - index * 0.15,
                background: color,
                filter: 'blur(2px)',
            }}
            className="absolute w-1.5 h-1.5 rounded-full"
        />
    );
};

export default GhostCursor;
