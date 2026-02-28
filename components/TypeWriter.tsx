
import React, { useEffect, useRef, useState } from 'react';

interface TypeWriterProps {
    lines: string[];
    className?: string;
    speed?: number;   // ms per char, default 40
    loop?: boolean;
    pauseMs?: number; // pause between lines, default 800
}

const TypeWriter: React.FC<TypeWriterProps> = ({
    lines, className = '', speed = 38, loop = false, pauseMs = 900,
}) => {
    const [display, setDisplay] = useState('');
    const [lineIdx, setLineIdx] = useState(0);
    const [charIdx, setCharIdx] = useState(0);
    const [pausing, setPausing] = useState(false);

    useEffect(() => {
        if (pausing) {
            const t = setTimeout(() => {
                setPausing(false);
                const next = lineIdx + 1;
                if (next < lines.length) {
                    setLineIdx(next);
                    setCharIdx(0);
                    setDisplay('');
                } else if (loop) {
                    setLineIdx(0);
                    setCharIdx(0);
                    setDisplay('');
                }
            }, pauseMs);
            return () => clearTimeout(t);
        }

        if (lineIdx >= lines.length) return;
        const line = lines[lineIdx];
        if (charIdx < line.length) {
            const t = setTimeout(() => {
                setDisplay(line.slice(0, charIdx + 1));
                setCharIdx(c => c + 1);
            }, speed);
            return () => clearTimeout(t);
        } else {
            setPausing(true);
        }
    }, [charIdx, lineIdx, pausing, lines, speed, loop, pauseMs]);

    return (
        <span className={className}>
            {display}
            <span className="cursor text-cyan-500">_</span>
        </span>
    );
};

export default TypeWriter;
