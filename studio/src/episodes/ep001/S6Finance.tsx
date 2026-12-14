// S6 财务：2025 营收 → 海外拆分 → 2026 前三季度 → 静默 → Q3 利润下滑 → 券商分析原因 → 波动
import React from "react";
import { AbsoluteFill } from "remotion";
import { prog, ease, lerp, noise1 } from "../../lib/core";
import { FONT } from "../../lib/theme";

const BASE = 1120;
const K = 620 / 167.29; // 像素/亿元
const GOLD = "#f2b544";
const RED = "#e0614b";

const Bar: React.FC<{ x: number; v: number; p: number; fill: string; w?: number; label?: string; sub?: string; dashed?: boolean }> = ({
  x, v, p, fill, w = 170, label, sub, dashed,
}) => {
  const h = v * K * ease.out(p);
  return (
    <g>
      <rect x={x - w / 2} y={BASE - h} width={w} height={h} fill={fill} rx={6}
        stroke={dashed ? "rgba(255,255,255,0.5)" : "none"} strokeDasharray={dashed ? "10 8" : undefined} strokeWidth={dashed ? 3 : 0} />
      {label && (
        <text x={x} y={BASE - h - 22} textAnchor="middle" fontFamily={FONT.sans} fontWeight={700} fontSize={42} fill="#f5f1ea" opacity={prog(p, 0.6, 1)}
          style={{ fontVariantNumeric: "tabular-nums" }}>{label}</text>
      )}
      {sub && (
        <text x={x} y={BASE + 52} textAnchor="middle" fontFamily={FONT.sans} fontSize={32} fill="#a7a199">{sub}</text>
      )}
    </g>
  );
};

const Icon: React.FC<{ x: number; y: number; p: number; label: string; children: React.ReactNode }> = ({ x, y, p, label, children }) => (
  <g transform={`translate(${x} ${y})`} opacity={p}>
    <circle r={105} fill="rgba(224,97,75,0.08)" stroke="rgba(224,97,75,0.6)" strokeWidth={3} />
    <g stroke="#f5f1ea" strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round">{children}</g>
    <text y={170} textAnchor="middle" fontFamily={FONT.sans} fontWeight={700} fontSize={40} fill="#f5f1ea">{label}</text>
  </g>
);

export const S6Finance: React.FC<{ L: number }> = ({ L }) => {
  const enter = prog(L, 0, 0.6);
  const chartO = 1 - prog(L, 10.4, 10.9);
  const dim = prog(L, 10.36, 10.5);
  const splitP = ease.inOut(prog(L, 3.9, 4.9));
  const p24 = prog(L, 0.3, 1.3);
  const p25 = prog(L, 0.6, 1.8);
  const p26 = prog(L, 7.8, 9.0);
  const profitO = Math.min(prog(L, 10.9, 11.4), 1 - prog(L, 13.6, 14.0));
  const pQ = prog(L, 11.0, 12.0);
  const causes = prog(L, 13.9, 14.3) * (1 - prog(L, 17.0, 17.5));
  const waves = prog(L, 17.2, 17.8);
  const overseasH = 68.48 * K * splitP;

  return (
    <AbsoluteFill style={{ background: "#0d0e11", opacity: enter }}>
      <svg width={1080} height={1920}>
        <defs>
          <linearGradient id="f-gold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f6c766" />
            <stop offset="1" stopColor="#b9822a" />
          </linearGradient>
          <pattern id="f-hatch" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="14" height="14" fill="rgba(242,181,68,0.35)" />
            <line x1="0" y1="0" x2="0" y2="14" stroke="rgba(242,181,68,0.9)" strokeWidth="5" />
          </pattern>
        </defs>
        {/* ── 营收柱 ── */}
        <g opacity={chartO * (1 - dim * 0.5)}>
          <text x={110} y={330} fontFamily={FONT.sans} fontSize={32} fill="#a7a199" letterSpacing="0.1em">营业收入（亿元）</text>
          <line x1={90} y1={BASE} x2={990} y2={BASE} stroke="rgba(255,255,255,0.25)" strokeWidth={2} />
          <Bar x={250} v={151.97} p={p24} fill="rgba(167,161,153,0.35)" label="152.0" sub="2024" />
          <Bar x={520} v={167.29} p={p25} fill="url(#f-gold)" label="167.29" sub="2025" />
          {/* 2025 拆分：海外 / 国内 */}
          {splitP > 0 && (
            <g>
              <rect x={435} y={BASE - 167.29 * K} width={170} height={overseasH} fill="#ffe2a0" rx={6} />
              <rect x={435} y={BASE - 167.29 * K + overseasH - 3} width={170} height={6} fill="#0d0e11" />
              <text x={520} y={BASE - 167.29 * K + overseasH / 2 + 14} textAnchor="middle" fontFamily={FONT.sans} fontWeight={700} fontSize={34} fill="#3b2608" opacity={splitP}>海外</text>
              <text x={520} y={BASE - (167.29 - 68.48) * K / 2 + 14} textAnchor="middle" fontFamily={FONT.sans} fontWeight={700} fontSize={34} fill="#3b2608" opacity={splitP}>国内</text>
              <g opacity={prog(L, 4.6, 5.2) * (1 - prog(L, 7.3, 7.7))}>
                <line x1={612} y1={BASE - 167.29 * K + overseasH / 2} x2={660} y2={BASE - 167.29 * K + overseasH / 2} stroke="#ffe2a0" strokeWidth={3} />
                <text x={668} y={BASE - 167.29 * K + overseasH / 2 - 6} fontFamily={FONT.sans} fontWeight={700} fontSize={40} fill="#ffe2a0">+19.9%</text>
                <text x={668} y={BASE - 167.29 * K + overseasH / 2 + 38} fontFamily={FONT.sans} fontSize={30} fill="#a7a199">约占四成</text>
              </g>
            </g>
          )}
          {/* 2026 前三季度（不同统计期，单独标注） */}
          <g opacity={prog(L, 7.6, 7.9)}>
            <line x1={680} y1={BASE - 40} x2={680} y2={BASE + 70} stroke="rgba(255,255,255,0.2)" strokeWidth={2} strokeDasharray="6 6" />
            <Bar x={840} v={136.08} p={p26} fill="url(#f-hatch)" label="136.08" />
            <rect x={755} y={BASE - 117.87 * K} width={170} height={4} fill="#f5f1ea" opacity={prog(L, 8.6, 9.0)} />
            <text x={840} y={BASE - 117.87 * K + 40} textAnchor="middle" fontFamily={FONT.sans} fontSize={26} fill="#2a1d08" opacity={prog(L, 8.6, 9.0)}>去年同期</text>
            <text x={840} y={BASE + 52} textAnchor="middle" fontFamily={FONT.sans} fontSize={32} fill="#a7a199">2026 前三季度</text>
          </g>
        </g>

        {/* ── Q3 净利润：同比下滑 ── */}
        {profitO > 0 && (
          <g opacity={profitO}>
            <text x={540} y={420} textAnchor="middle" fontFamily={FONT.sans} fontSize={34} fill="#a7a199" letterSpacing="0.1em">第三季度 · 归母净利润</text>
            {[
              { x: 380, v: 317, label: "去年 Q3", c: "rgba(167,161,153,0.4)" },
              { x: 700, v: 290.2, label: "2026 Q3", c: RED },
            ].map((b, i) => {
              const h = b.v * 1.7 * ease.out(prog(pQ, i * 0.25, 0.7 + i * 0.25));
              return (
                <g key={b.label}>
                  <rect x={b.x - 100} y={1060 - h} width={200} height={h} fill={b.c} rx={6} />
                  <text x={b.x} y={1112} textAnchor="middle" fontFamily={FONT.sans} fontSize={34} fill="#a7a199">{b.label}</text>
                </g>
              );
            })}
            <text x={700} y={1060 - 290.2 * 1.7 - 30} textAnchor="middle" fontFamily={FONT.sans} fontWeight={700} fontSize={44} fill="#f5f1ea" opacity={prog(L, 11.8, 12.3)}>2.90 亿</text>
            <path d={`M 480 ${1060 - 317 * 1.7 - 20} L 600 ${1060 - 290.2 * 1.7 - 80}`} stroke={RED} strokeWidth={5} strokeDasharray="12 10" opacity={prog(L, 12.0, 12.4)} />
            <text x={540} y={1190} textAnchor="middle" fontFamily={FONT.sans} fontSize={30} fill="#a7a199" opacity={prog(L, 12.2, 12.7)}>
              Q3 毛利率 22.26%，同比下降 2.17 个百分点
            </text>
          </g>
        )}

        {/* ── 券商分析的原因 ── */}
        {causes > 0 && (
          <g opacity={causes}>
            <Icon x={250} y={760} p={prog(L, 14.1, 14.6)} label="汇率">
              <path d="M -45 -20 L 40 -20 M 25 -35 L 40 -20 L 25 -5 M 45 20 L -40 20 M -25 5 L -40 20 L -25 35" />
            </Icon>
            <Icon x={540} y={760} p={prog(L, 14.5, 15.0)} label="海运">
              <path d="M -55 10 L 55 10 L 40 40 L -40 40 Z M -30 10 L -30 -15 L 20 -15 L 20 10 M -20 -15 L -20 -35 L 5 -35 L 5 -15" />
            </Icon>
            <Icon x={820} y={760} p={prog(L, 14.9, 15.4)} label="原料·能源">
              <path d="M 0 -45 Q 35 0 30 20 Q 25 45 0 45 Q -25 45 -30 20 Q -35 0 0 -45 Z" />
            </Icon>
          </g>
        )}

        {/* ── 波动 ── */}
        {waves > 0 && (
          <g opacity={waves * (1 - prog(L, 19.4, 20))}>
            {[0, 1, 2].map((k) => {
              const pts: string[] = [];
              for (let x = -20; x <= 1100; x += 12) {
                const amp = (40 + k * 22) * (0.6 + 0.4 * Math.sin(L * 0.8 + k));
                const y = 820 + k * 70 + Math.sin(x * 0.012 + L * (1.6 + k * 0.4) + k) * amp + noise1(x * 0.01 + L, k) * 14;
                pts.push(`${x},${y.toFixed(1)}`);
              }
              return <polyline key={k} points={pts.join(" ")} fill="none" stroke={k === 1 ? GOLD : "rgba(245,241,234,0.35)"} strokeWidth={k === 1 ? 5 : 3} />;
            })}
          </g>
        )}
      </svg>
    </AbsoluteFill>
  );
};

export const _l = lerp;
