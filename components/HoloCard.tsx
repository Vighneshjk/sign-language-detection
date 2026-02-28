
import React, { useRef, useCallback, ReactNode } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';

interface HoloCardProps {
    children: ReactNode;
    className?: string;
    style?: React.CSSProperties;
    depth?: number;        // tilt depth, default 12
    glare?: boolean;       // show glare overlay, default true
    borderGlow?: boolean;  // animated border, default true
}

const HoloCard: React.FC<HoloCardProps> = ({
    children,
    className = '',
    style = {},
    depth = 12,
    glare = true,
    borderGlow = true,
}) => {
    const cardRef = useRef<HTMLDivElement>(null);

    const rawX = useMotionValue(0);
    const rawY = useMotionValue(0);

    const springX = useSpring(rawX, { stiffness: 200, damping: 25 });
    const springY = useSpring(rawY, { stiffness: 200, damping: 25 });

    const rotateX = useTransform(springY, [-0.5, 0.5], [depth, -depth]);
    const rotateY = useTransform(springX, [-0.5, 0.5], [-depth, depth]);

    // Glare position from motion values
    const glareX = useTransform(springX, [-0.5, 0.5], ['0%', '200%']);
    const glareY = useTransform(springY, [-0.5, 0.5], ['200%', '-100%']);

    const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
        const rect = cardRef.current!.getBoundingClientRect();
        rawX.set((e.clientX - rect.left) / rect.width - 0.5);
        rawY.set((e.clientY - rect.top) / rect.height - 0.5);
    }, [rawX, rawY]);

    const handleMouseLeave = useCallback(() => {
        rawX.set(0);
        rawY.set(0);
    }, [rawX, rawY]);

    return (
        <div style={{ perspective: '1200px' }}>
            <motion.div
                ref={cardRef}
                onMouseMove={handleMouseMove}
                onMouseLeave={handleMouseLeave}
                style={{
                    rotateX,
                    rotateY,
                    transformStyle: 'preserve-3d',
                    position: 'relative',
                    ...style,
                }}
                className={`relative overflow-hidden ${className}`}
            >
                {/* Animated holographic border */}
                {borderGlow && (
                    <motion.div
                        className="absolute inset-0 rounded-[inherit] pointer-events-none"
                        style={{ zIndex: 0 }}
                    >
                        <motion.div
                            animate={{ rotate: 360 }}
                            transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
                            className="absolute -inset-[1px] rounded-[inherit]"
                            style={{
                                background: 'conic-gradient(from 0deg, transparent 70%, rgba(0,245,255,0.6) 80%, rgba(120,0,255,0.4) 90%, transparent 100%)',
                                borderRadius: 'inherit',
                            }}
                        />
                        {/* Mask to show only border */}
                        <div
                            className="absolute inset-[1px] rounded-[inherit]"
                            style={{ background: 'rgba(5,14,28,0.75)', backdropFilter: 'blur(24px)' }}
                        />
                    </motion.div>
                )}

                {/* Content */}
                <div style={{ position: 'relative', zIndex: 1 }}>
                    {children}
                </div>

                {/* Glare overlay */}
                {glare && (
                    <motion.div
                        className="absolute inset-0 pointer-events-none rounded-[inherit]"
                        style={{
                            zIndex: 2,
                            background: 'transparent',
                            mixBlendMode: 'overlay',
                        }}
                    >
                        <motion.div
                            style={{
                                position: 'absolute',
                                width: '60%',
                                height: '60%',
                                borderRadius: '50%',
                                background: 'radial-gradient(circle, rgba(255,255,255,0.06) 0%, transparent 70%)',
                                left: glareX,
                                top: glareY,
                                translateX: '-50%',
                                translateY: '-50%',
                            }}
                        />
                    </motion.div>
                )}
            </motion.div>
        </div>
    );
};

export default HoloCard;
