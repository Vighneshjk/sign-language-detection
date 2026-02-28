
import React, { useEffect, useRef, useState, useCallback } from 'react';

interface GlitchTextProps {
    text: string;
    className?: string;
    style?: React.CSSProperties;
    /** How often the glitch fires in ms — default 3000 */
    interval?: number;
    tag?: 'h1' | 'h2' | 'h3' | 'h4' | 'p' | 'span' | 'div';
}

const GLITCH_CHARS = '!<>-_\\/[]{}—=+*^?#ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@$%&';

function scramble(text: string, progress: number): string {
    return text
        .split('')
        .map((char, i) => {
            if (char === ' ') return ' ';
            if (i / text.length < progress) return char;
            return GLITCH_CHARS[Math.floor(Math.random() * GLITCH_CHARS.length)];
        })
        .join('');
}

const GlitchText: React.FC<GlitchTextProps> = ({
    text,
    className = '',
    style = {},
    interval = 3500,
    tag: Tag = 'span',
}) => {
    const [display, setDisplay] = useState(text);
    const [isGlitching, setGlitching] = useState(false);
    const timerRef = useRef<number>(0);

    const runGlitch = useCallback(() => {
        setGlitching(true);
        let progress = 0;
        const frames = 20;
        let frame = 0;

        const step = () => {
            frame++;
            progress = frame / frames;
            setDisplay(scramble(text, progress));
            if (frame < frames) {
                timerRef.current = window.setTimeout(step, 35);
            } else {
                setDisplay(text);
                setGlitching(false);
            }
        };
        step();
    }, [text]);

    useEffect(() => {
        // Initial glitch
        const init = window.setTimeout(runGlitch, 600);
        const id = window.setInterval(runGlitch, interval);
        return () => {
            clearTimeout(init);
            clearInterval(id);
            clearTimeout(timerRef.current);
        };
    }, [runGlitch, interval]);

    return (
        <Tag
            className={className}
            style={{
                position: 'relative',
                display: 'inline-block',
                ...style,
            }}
            data-text={text}
        >
            {/* Red channel offset (chromatic aberration) */}
            {isGlitching && (
                <span
                    aria-hidden
                    style={{
                        position: 'absolute',
                        top: 0, left: 0,
                        color: '#ff003c',
                        opacity: 0.65,
                        transform: 'translate(-2px, 1px)',
                        mixBlendMode: 'screen',
                        pointerEvents: 'none',
                        userSelect: 'none',
                        letterSpacing: 'inherit',
                    }}
                >
                    {display}
                </span>
            )}
            {/* Blue channel offset */}
            {isGlitching && (
                <span
                    aria-hidden
                    style={{
                        position: 'absolute',
                        top: 0, left: 0,
                        color: '#0066ff',
                        opacity: 0.65,
                        transform: 'translate(2px, -1px)',
                        mixBlendMode: 'screen',
                        pointerEvents: 'none',
                        userSelect: 'none',
                        letterSpacing: 'inherit',
                    }}
                >
                    {display}
                </span>
            )}
            {/* Main text */}
            <span style={{ position: 'relative', zIndex: 2 }}>{display}</span>
        </Tag>
    );
};

export default GlitchText;
