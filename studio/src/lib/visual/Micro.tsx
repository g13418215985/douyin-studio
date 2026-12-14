/**
 * Micro —— 显微镜下的世界（暗场显微风格）。
 * 可复用于：生物/发酵/制药/材料等“看不见的原理”讲解。
 *
 * 元件：YeastCell（含出芽）、Bubble（CO₂ 气泡）、Strands（面筋网络，受气泡挤压变形）、
 *       DepthCells（前后景虚化细胞，营造景深）、SugarParticle（葡萄糖分子）
 */
import React from "react";
import { lerp, noise1, rand, clamp } from "../core";

export const MicroDefs: React.FC = () => (
  <defs>
    <radialGradient id="m-bg" cx="0.5" cy="0.42" r="0.75">
      <stop offset="0" stopColor="#0b3a40" />
      <stop offset="0.55" stopColor="#06222a" />
      <stop offset="1" stopColor="#020b0f" />
    </radialGradient>
    <radialGradient id="m-cell" cx="0.42" cy="0.38" r="0.62">
      <stop offset="0" stopColor="rgba(190,245,225,0.10)" />
      <stop offset="0.72" stopColor="rgba(150,235,205,0.22)" />
      <stop offset="0.9" stopColor="rgba(190,255,232,0.65)" />
      <stop offset="1" stopColor="rgba(230,255,246,0.95)" />
    </radialGradient>
    <radialGradient id="m-vac" cx="0.45" cy="0.4" r="0.6">
      <stop offset="0" stopColor="rgba(220,255,245,0.05)" />
      <stop offset="0.85" stopColor="rgba(200,250,235,0.22)" />
      <stop offset="1" stopColor="rgba(230,255,248,0.55)" />
    </radialGradient>
    <radialGradient id="m-blur" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stopColor="rgba(140,220,200,0.05)" />
      <stop offset="0.7" stopColor="rgba(140,220,200,0.12)" />
      <stop offset="0.88" stopColor="rgba(170,240,220,0.22)" />
      <stop offset="1" stopColor="rgba(170,240,220,0)" />
    </radialGradient>
    <radialGradient id="m-bubble" cx="0.38" cy="0.32" r="0.7">
      <stop offset="0" stopColor="rgba(255,255,255,0.08)" />
      <stop offset="0.8" stopColor="rgba(200,250,255,0.10)" />
      <stop offset="0.95" stopColor="rgba(220,255,255,0.7)" />
      <stop offset="1" stopColor="rgba(255,255,255,0.0)" />
    </radialGradient>
    <radialGradient id="m-sugar" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stopColor="rgba(255,230,160,1)" />
      <stop offset="0.5" stopColor="rgba(255,200,110,0.6)" />
      <stop offset="1" stopColor="rgba(255,190,90,0)" />
    </radialGradient>
    <filter id="m-tex" x="-20%" y="-20%" width="140%" height="140%">
      <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="3" />
      <feColorMatrix values="0 0 0 0 0.75  0 0 0 0 1  0 0 0 0 0.9  0 0 0 0.35 0" />
      <feComposite in2="SourceGraphic" operator="in" />
    </filter>
    <filter id="m-glow" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="6" result="b" />
      <feMerge>
        <feMergeNode in="b" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
  </defs>
);

/** 一个酵母细胞；bud 0..1 出芽进度（>0.85 开始分离），seed 让每个细胞形状略不同 */
export const YeastCell: React.FC<{
  x: number; y: number; r: number; t: number; seed?: number; bud?: number; budAngle?: number; opacity?: number;
}> = ({ x, y, r, t, seed = 0, bud = 0, budAngle = -0.6, opacity = 1 }) => {
  const rx = r * (1 + 0.08 * rand(seed + 1));
  const ry = r * (0.86 + 0.06 * rand(seed + 2));
  const rot = rand(seed + 3) * 60 - 30 + noise1(t * 0.2, seed) * 4;
  const wob = 1 + 0.015 * Math.sin(t * 1.3 + seed);
  const bp = clamp(bud / 0.85);
  const sep = clamp((bud - 0.85) / 0.15);
  const br = r * 0.62 * Math.sqrt(bp);
  const dist = rx * 0.98 + br * 0.75 + sep * r * 0.5;
  const bx = Math.cos(budAngle) * dist;
  const by = Math.sin(budAngle) * dist;
  const id = `yc${seed}`;
  return (
    <g transform={`translate(${x},${y})`} opacity={opacity}>
      <g transform={`rotate(${rot}) scale(${wob})`}>
        <clipPath id={id}>
          <ellipse cx={0} cy={0} rx={rx} ry={ry} />
        </clipPath>
        <ellipse cx={0} cy={0} rx={rx} ry={ry} fill="url(#m-cell)" />
        <rect x={-rx} y={-ry} width={rx * 2} height={ry * 2} filter="url(#m-tex)" clipPath={`url(#${id})`} opacity={0.8} />
        {/* 液泡 */}
        <ellipse cx={rx * 0.18} cy={-ry * 0.05} rx={rx * 0.42} ry={ry * 0.4} fill="url(#m-vac)" />
        {/* 颗粒 */}
        {Array.from({ length: 9 }).map((_, i) => {
          const a = rand(seed * 7 + i) * Math.PI * 2;
          const d = 0.35 + 0.45 * rand(seed * 11 + i);
          return (
            <circle key={i} cx={Math.cos(a) * rx * d * 0.9} cy={Math.sin(a) * ry * d * 0.9}
              r={r * (0.03 + 0.03 * rand(seed + i * 3))} fill="rgba(220,255,240,0.55)" />
          );
        })}
        <ellipse cx={-rx * 0.35} cy={-ry * 0.45} rx={rx * 0.28} ry={ry * 0.12} fill="rgba(255,255,255,0.18)" />
        {/* 芽 */}
        {bud > 0 && (
          <g transform={`translate(${bx},${by})`}>
            <ellipse rx={br * 1.05} ry={br * 0.92} fill="url(#m-cell)" />
            <ellipse cx={br * 0.1} rx={br * 0.4} ry={br * 0.35} fill="url(#m-vac)" />
            {sep < 1 && (
              <ellipse cx={-Math.cos(0) * br * 0.9} cy={0} rx={br * 0.35 * (1 - sep)} ry={br * 0.45 * (1 - sep)}
                fill="rgba(200,255,235,0.35)" transform={`rotate(${(budAngle * 180) / Math.PI + 180})`} />
            )}
          </g>
        )}
      </g>
    </g>
  );
};

export const Bubble: React.FC<{ x: number; y: number; r: number; opacity?: number }> = ({ x, y, r, opacity = 1 }) =>
  r <= 0.5 ? null : (
    <g opacity={opacity}>
      <circle cx={x} cy={y} r={r} fill="url(#m-bubble)" />
      <circle cx={x} cy={y} r={r} fill="none" stroke="rgba(220,255,255,0.55)" strokeWidth={Math.max(1, r * 0.03)} />
      <ellipse cx={x - r * 0.38} cy={y - r * 0.42} rx={r * 0.22} ry={r * 0.12} fill="rgba(255,255,255,0.55)"
        transform={`rotate(-35 ${x - r * 0.38} ${y - r * 0.42})`} />
    </g>
  );

/** 面筋网络：一组波浪状纤维；bubbles 会把附近的纤维向外推开 */
export const Strands: React.FC<{
  t: number; bubbles: { x: number; y: number; r: number }[]; opacity?: number; count?: number; seed?: number;
}> = ({ t, bubbles, opacity = 1, count = 14, seed = 0 }) => {
  const paths = Array.from({ length: count }).map((_, i) => {
    const y0 = -100 + (i / count) * 2100 + rand(i + seed) * 80;
    const ang = (rand(i + 50 + seed) - 0.5) * 0.7;
    const pts: string[] = [];
    for (let k = 0; k <= 40; k++) {
      let x = -100 + k * 33;
      let y = y0 + Math.tan(ang) * x + Math.sin(k * 0.45 + i + t * 0.6) * 18 + noise1(k * 0.2 + t * 0.3, i + seed) * 26;
      for (const b of bubbles) {
        const dx = x - b.x;
        const dy = y - b.y;
        const d = Math.hypot(dx, dy) + 0.001;
        const push = b.r * 1.15;
        if (d < push) {
          x = b.x + (dx / d) * push;
          y = b.y + (dy / d) * push;
        } else if (d < push * 1.8) {
          const f = (1 - (d - push) / (push * 0.8)) * 0.35 * b.r;
          x += (dx / d) * f * 0.4;
          y += (dy / d) * f * 0.4;
        }
      }
      pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }
    return { d: `M${pts.join(" L")}`, w: 2 + rand(i + 90 + seed) * 5, o: 0.12 + rand(i + 70 + seed) * 0.2 };
  });
  return (
    <g opacity={opacity}>
      {paths.map((p, i) => (
        <path key={i} d={p.d} fill="none" stroke={`rgba(190,240,220,${p.o})`} strokeWidth={p.w} strokeLinecap="round" />
      ))}
    </g>
  );
};

/** 景深：前后景失焦细胞缓慢漂移 */
export const DepthCells: React.FC<{ t: number; layer: "back" | "front"; opacity?: number }> = ({ t, layer, opacity = 1 }) => {
  const n = layer === "back" ? 14 : 4;
  return (
    <g opacity={opacity}>
      {Array.from({ length: n }).map((_, i) => {
        const s = layer === "back" ? 30 + rand(i) * 50 : 220 + rand(i + 5) * 160;
        const x = (rand(i + 9) * 1300 - 100 + t * (layer === "back" ? 6 : 28) * (rand(i + 3) > 0.5 ? 1 : -1)) % 1300;
        const y = rand(i + 19) * 2000 + noise1(t * 0.1 + i, i) * 40;
        return (
          <ellipse key={i} cx={x} cy={y} rx={s} ry={s * 0.86} fill="url(#m-blur)"
            opacity={layer === "back" ? 0.5 : 0.35} />
        );
      })}
    </g>
  );
};

/** 葡萄糖：六元环小分子，发光 */
export const Sugar: React.FC<{ x: number; y: number; s: number; rot: number; opacity: number }> = ({ x, y, s, rot, opacity }) => {
  const pts = Array.from({ length: 6 }).map((_, i) => {
    const a = (i / 6) * Math.PI * 2;
    return `${(Math.cos(a) * s).toFixed(1)},${(Math.sin(a) * s).toFixed(1)}`;
  });
  return (
    <g transform={`translate(${x},${y}) rotate(${rot})`} opacity={opacity}>
      <circle r={s * 2.4} fill="url(#m-sugar)" opacity={0.5} />
      <polygon points={pts.join(" ")} fill="none" stroke="#ffe2a0" strokeWidth={s * 0.22} strokeLinejoin="round" />
    </g>
  );
};

export const microLerp = lerp;
