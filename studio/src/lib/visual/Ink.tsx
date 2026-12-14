/**
 * Ink —— 纸本水墨/钢笔线描风格（历史段落专用视觉语言）
 * - Paper：带纤维感的旧纸
 * - InkStroke：按进度“画出来”的线（pathLength 归一化），双描边模拟手绘
 * - Wash：水彩晕染填充
 * - Seal：朱红印章
 */
import React from "react";
import { AbsoluteFill } from "remotion";
import { FONT } from "../theme";

export const Paper: React.FC<{ tone?: string; darken?: number }> = ({ tone = "#ecdfc4", darken = 0 }) => (
  <AbsoluteFill>
    <svg width={1080} height={1920}>
      <defs>
        <filter id="p-fiber" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9 0.02" numOctaves="2" seed="2" />
          <feColorMatrix values="0 0 0 0 0.45  0 0 0 0 0.35  0 0 0 0 0.22  0 0 0 0.16 0" />
        </filter>
        <filter id="p-blot" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.006" numOctaves="3" seed="8" />
          <feColorMatrix values="0 0 0 0 0.5  0 0 0 0 0.38  0 0 0 0 0.22  0 0 0 0.22 0" />
        </filter>
        <radialGradient id="p-vig" cx="0.5" cy="0.45" r="0.75">
          <stop offset="0.6" stopColor="rgba(90,60,30,0)" />
          <stop offset="1" stopColor="rgba(90,60,30,0.45)" />
        </radialGradient>
      </defs>
      <rect width={1080} height={1920} fill={tone} />
      <rect width={1080} height={1920} filter="url(#p-blot)" />
      <rect width={1080} height={1920} filter="url(#p-fiber)" />
      <rect width={1080} height={1920} fill="url(#p-vig)" />
      <rect width={1080} height={1920} fill={`rgba(20,12,6,${darken})`} />
    </svg>
  </AbsoluteFill>
);

export const INK = "#2e2116";

export const InkStroke: React.FC<{
  d: string; p: number; w?: number; color?: string; opacity?: number; rough?: boolean; fill?: string; fillP?: number; base?: string;
}> = ({ d, p, w = 4, color = INK, opacity = 1, rough = true, fill, fillP = 0, base }) => {
  if (p <= 0 && fillP <= 0) return null;
  return (
    <g opacity={opacity}>
      {base && p > 0 && <path d={d} fill={base} stroke="none" />}
      {fill && fillP > 0 && <path d={d} fill={fill} opacity={fillP} stroke="none" />}
      <path d={d} pathLength={1} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round"
        strokeDasharray="1 1" strokeDashoffset={1 - Math.min(1, p)} />
      {rough && (
        <path d={d} pathLength={1} fill="none" stroke={color} strokeWidth={w * 0.45} strokeLinecap="round" opacity={0.45}
          strokeDasharray="1 1" strokeDashoffset={1 - Math.min(1, p * 1.05)} transform="translate(2.5 1.5)" />
      )}
    </g>
  );
};

export const Seal: React.FC<{ x: number; y: number; text: string; size?: number; p: number }> = ({ x, y, text, size = 120, p }) => (
  <g transform={`translate(${x} ${y}) scale(${1.25 - 0.25 * Math.min(1, p)})`} opacity={Math.min(1, p * 1.6)}>
    <rect x={-size / 2} y={-size / 2} width={size} height={size} rx={10} fill="#b3382a" opacity={0.92} />
    <rect x={-size / 2 + 8} y={-size / 2 + 8} width={size - 16} height={size - 16} rx={6} fill="none" stroke="#f3e2c8" strokeWidth={3} />
    <text x={0} y={size * 0.16} textAnchor="middle" fontFamily={FONT.serif} fontWeight={900} fontSize={size * 0.42} fill="#f3e2c8">
      {text}
    </text>
  </g>
);

/** 根据噪声生成山脉剪影路径（可复用到任何山水/地理场景） */
export const ridge = (y0: number, amp: number, seed: number, x0 = -40, x1 = 1120, step = 20) => {
  const pts: string[] = [];
  for (let x = x0; x <= x1; x += step) {
    const v =
      Math.sin(x * 0.006 + seed) * 0.5 +
      Math.sin(x * 0.017 + seed * 2.3) * 0.3 +
      Math.sin(x * 0.041 + seed * 4.1) * 0.12;
    pts.push(`${x},${(y0 - Math.abs(v) * amp - v * amp * 0.4).toFixed(1)}`);
  }
  return `M${pts.join(" L")}`;
};
