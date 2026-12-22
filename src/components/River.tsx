import { useLayoutEffect, useRef, useState } from 'react';

const PATH = 'M-12 66 C 34 66, 44 22, 96 24 S 158 78, 214 66 S 268 26, 318 34';

/** The stretch of river between the last key tag and the next one. */
export function River({ ratio, color }: { ratio: number; color: string }) {
  const path = useRef<SVGPathElement>(null);
  const [dot, setDot] = useState({ x: 0, y: 66 });
  // Keep the marker on screen at both ends of the bend.
  const at = 0.06 + Math.min(1, Math.max(0, ratio)) * 0.88;
  useLayoutEffect(() => {
    const p = path.current;
    if (p?.getPointAtLength) {
      const { x, y } = p.getPointAtLength(p.getTotalLength() * at);
      setDot({ x, y });
    }
  }, [at]);
  return (
    <svg className="river" viewBox="0 0 360 92" aria-hidden>
      <path d={PATH} className="river-bed" />
      <path d={PATH} className="river-run" ref={path} pathLength={1} strokeDasharray={`${at} 1`} />
      <circle cx={dot.x} cy={dot.y} r="11" className="river-dot" />
      <KeyTagShape x={318} y={10} color={color} />
    </svg>
  );
}

export function KeyTagShape({ x = 0, y = 0, color }: { x?: number; y?: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M12 0 L24 11 V46 H0 V11 Z" fill={color} stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="12" cy="13" r="3.4" fill="#0B4F60" stroke="#fff" strokeWidth="1.4" />
    </g>
  );
}
