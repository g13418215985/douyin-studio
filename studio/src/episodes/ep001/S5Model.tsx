// S5 商业模式：甘蔗 → 糖蜜 → 发酵罐“养”酵母 → 整颗卖 / 拆开卖 → 一个细胞，很多门生意
import React from "react";
import { AbsoluteFill } from "remotion";
import { MicroDefs, YeastCell } from "../../lib/visual/Micro";
import { prog, ease, lerp, tween, rand, noise1 } from "../../lib/core";
import { FONT } from "../../lib/theme";

const Cane: React.FC<{ x: number; t: number; h: number; seed: number }> = ({ x, t, h, seed }) => {
  const sway = noise1(t * 0.4, seed) * 4;
  const segs = 7;
  return (
    <g transform={`rotate(${sway} ${x} 620)`}>
      {Array.from({ length: segs }).map((_, i) => {
        const y = 620 - (i + 1) * (h / segs);
        return (
          <g key={i}>
            <rect x={x - 16} y={y} width={32} height={h / segs - 4} rx={8} fill="url(#cane)" />
            <rect x={x - 18} y={y + h / segs - 6} width={36} height={6} rx={3} fill="#5d6b2a" />
          </g>
        );
      })}
      <path d={`M ${x} ${620 - h} q -60 -60 -110 -40 M ${x} ${620 - h} q 50 -80 110 -60 M ${x} ${620 - h} q 0 -90 -20 -130`}
        stroke="#6f9a3a" strokeWidth={10} fill="none" strokeLinecap="round" />
    </g>
  );
};

const Tank: React.FC<{ L: number; cells: number }> = ({ L, cells }) => (
  <g>
    <defs>
      <linearGradient id="tank" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#4b5058" />
        <stop offset="0.25" stopColor="#c9ced6" />
        <stop offset="0.45" stopColor="#f2f4f7" />
        <stop offset="0.7" stopColor="#9aa0a9" />
        <stop offset="1" stopColor="#3a3e45" />
      </linearGradient>
      <linearGradient id="liquid" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#c98b2e" />
        <stop offset="1" stopColor="#6d3f12" />
      </linearGradient>
      <clipPath id="win"><rect x={400} y={760} width={280} height={330} rx={26} /></clipPath>
    </defs>
    <rect x={330} y={700} width={420} height={480} rx={40} fill="url(#tank)" />
    <ellipse cx={540} cy={700} rx={210} ry={40} fill="#b9bec6" />
    <ellipse cx={540} cy={700} rx={150} ry={26} fill="#8d939c" />
    <path d="M 360 1180 L 380 1260 M 720 1180 L 700 1260" stroke="#545a63" strokeWidth={14} />
    {/* 观察窗：里面是糖蜜培养液与不断繁殖的酵母 */}
    <rect x={392} y={752} width={296} height={346} rx={30} fill="#2b2f35" />
    <g clipPath="url(#win)">
      <rect x={400} y={760} width={280} height={330} fill="url(#liquid)" />
      {Array.from({ length: cells }).map((_, i) => (
        <YeastCell key={i} x={420 + rand(i + 1) * 240 + noise1(L * 0.5 + i, i) * 10} y={790 + rand(i + 9) * 280 + noise1(L * 0.4 + i, i + 3) * 10}
          r={16 + rand(i + 4) * 8} t={L} seed={i + 40} opacity={0.9} />
      ))}
      {Array.from({ length: 14 }).map((_, i) => {
        const ph = (L * 0.5 + rand(i)) % 1;
        return <circle key={i} cx={420 + rand(i + 20) * 240} cy={1090 - ph * 340} r={3 + rand(i + 2) * 5} fill="rgba(255,230,180,0.5)" />;
      })}
      {/* 搅拌桨 */}
      <rect x={536} y={760} width={8} height={260} fill="#d8dce2" opacity={0.85} />
      <g transform={`translate(540 1010) scale(${Math.cos(L * 3)} 1)`}>
        <rect x={-70} y={-8} width={140} height={16} rx={6} fill="#d8dce2" opacity={0.85} />
      </g>
      <rect x={400} y={760} width={70} height={330} fill="rgba(255,255,255,0.08)" />
    </g>
    <text x={540} y={1225} textAnchor="middle" fontFamily={FONT.sans} fontSize={30} fill="#d8c6a8" letterSpacing="0.2em">发酵罐 · 示意</text>
  </g>
);

const Node: React.FC<{ x: number; y: number; label: string; p: number; icon: React.ReactNode }> = ({ x, y, label, p, icon }) => (
  <g transform={`translate(${x} ${y}) scale(${lerp(0.6, 1, ease.outBack(p))})`} opacity={Math.min(1, p * 1.5)}>
    <circle r={92} fill="rgba(242,181,68,0.10)" stroke="rgba(242,181,68,0.7)" strokeWidth={3} />
    <g>{icon}</g>
    <text y={140} textAnchor="middle" fontFamily={FONT.sans} fontWeight={700} fontSize={38} fill="#f8eedc">{label}</text>
  </g>
);

// 简洁线性图标（统一线宽/配色，保持一套视觉语言）
const I = {
  bread: (
    <g fill="none" stroke="#f2b544" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round">
      <path d="M -50 20 Q -55 -35 0 -38 Q 55 -35 50 20 Z" fill="rgba(242,181,68,0.25)" />
      <path d="M -20 -20 l 10 18 M 5 -24 l 10 18 M 28 -18 l 8 14" />
    </g>
  ),
  bun: (
    <g fill="rgba(255,250,240,0.85)" stroke="#f2b544" strokeWidth={5}>
      <path d="M -52 25 Q -50 -40 0 -42 Q 50 -40 52 25 Z" />
      <path d="M -12 -38 q 12 10 24 0" fill="none" />
    </g>
  ),
  bottle: (
    <g fill="rgba(242,181,68,0.2)" stroke="#f2b544" strokeWidth={6} strokeLinejoin="round">
      <path d="M -10 -55 L 10 -55 L 10 -25 Q 30 -15 30 10 L 30 50 L -30 50 L -30 10 Q -30 -15 -10 -25 Z" />
    </g>
  ),
  soup: (
    <g stroke="#f2b544" strokeWidth={6} fill="none" strokeLinecap="round">
      <path d="M -55 0 L 55 0 Q 50 45 0 48 Q -50 45 -55 0 Z" fill="rgba(242,181,68,0.25)" />
      <path d="M -20 -15 q -10 -15 0 -30 M 0 -15 q -10 -15 0 -30 M 20 -15 q -10 -15 0 -30" />
    </g>
  ),
  feed: (
    <g stroke="#f2b544" strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M -45 30 Q -40 -30 0 -40 Q 40 -30 45 30 Z" fill="rgba(242,181,68,0.2)" />
      <path d="M -15 -5 l 0 20 M 15 -5 l 0 20" />
    </g>
  ),
  leaf: (
    <g stroke="#f2b544" strokeWidth={6} fill="rgba(242,181,68,0.2)" strokeLinecap="round">
      <path d="M -40 40 Q -45 -40 45 -45 Q 40 40 -40 40 Z" />
      <path d="M -40 40 L 25 -25" fill="none" />
    </g>
  ),
  heart: (
    <g stroke="#f2b544" strokeWidth={6} fill="rgba(242,181,68,0.2)" strokeLinejoin="round">
      <path d="M 0 40 C -60 0 -45 -45 -15 -40 C 0 -38 0 -25 0 -22 C 0 -25 0 -38 15 -40 C 45 -45 60 0 0 40 Z" />
    </g>
  ),
};

export const S5Model: React.FC<{ L: number }> = ({ L }) => {
  const enter = ease.out(prog(L, 0, 0.8));
  // 糖蜜滴落
  const dropGrow = prog(L, 0.6, 2.0);
  const dropFall = ease.in(prog(L, 2.0, 2.6));
  const dropY = lerp(560, 700, dropFall);
  const dropR = lerp(4, 22, ease.out(dropGrow));
  const splash = prog(L, 2.6, 3.2);
  // 罐内细胞数随“养大”增加
  const cells = Math.round(lerp(2, 26, ease.inOut(prog(L, 3.4, 6.6))));
  // 产品段：罐体与甘蔗收起
  const part1 = 1 - ease.inOut(prog(L, 6.4, 7.2));
  // 整颗卖 / 拆开卖
  const whole = prog(L, 6.9, 7.6);
  const split = prog(L, 9.7, 10.4);
  const crack = ease.inOut(prog(L, 10.0, 11.0));
  const part2 = 1 - ease.inOut(prog(L, 13.0, 13.6));
  // 产品网络
  const net = prog(L, 13.4, 13.9);
  const nodes = [
    { label: "烘焙发面", icon: I.bun },
    { label: "酿造", icon: I.bottle },
    { label: "食品调味", icon: I.soup },
    { label: "营养健康", icon: I.heart },
    { label: "植物营养", icon: I.leaf },
    { label: "动物营养", icon: I.feed },
  ];

  return (
    <AbsoluteFill style={{ background: "#120e0a", opacity: enter }}>
      <svg width={1080} height={1920}>
        <MicroDefs />
        <defs>
          <radialGradient id="m5-glow" cx="0.5" cy="0.4" r="0.6">
            <stop offset="0" stopColor="rgba(242,181,68,0.18)" />
            <stop offset="1" stopColor="rgba(242,181,68,0)" />
          </radialGradient>
          <linearGradient id="cane" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#5f7f2b" />
            <stop offset="0.5" stopColor="#a8c25a" />
            <stop offset="1" stopColor="#4c6a22" />
          </linearGradient>
          <radialGradient id="molasses" cx="0.35" cy="0.3" r="0.7">
            <stop offset="0" stopColor="#e0a24a" />
            <stop offset="0.6" stopColor="#7a3f0f" />
            <stop offset="1" stopColor="#3b1c05" />
          </radialGradient>
        </defs>
        <rect width={1080} height={1920} fill="url(#m5-glow)" />

        {/* ── 原料 → 发酵 ── */}
        <g opacity={part1} transform={`translate(0 ${lerp(-60, 0, part1)})`}>
          {[180, 250, 320].map((x, i) => (
            <Cane key={x} x={x} t={L} h={230 + i * 25} seed={i} />
          ))}
          <text x={250} y={680} textAnchor="middle" fontFamily={FONT.sans} fontSize={30} fill="#b9c98a" opacity={prog(L, 0.4, 1)}>甘蔗 / 甜菜制糖</text>
          {/* 管道 → 出口 */}
          <path d="M 360 470 L 540 470 L 540 540" stroke="#7b6a55" strokeWidth={26} fill="none" strokeLinejoin="round" />
          <rect x={518} y={530} width={44} height={22} rx={6} fill="#5b4d3d" />
          {L < 2.65 && <ellipse cx={540} cy={dropY + dropR * 0.2} rx={dropR * 0.85} ry={dropR * 1.15} fill="url(#molasses)" />}
          {splash > 0 && splash < 1 && (
            <ellipse cx={540} cy={702} rx={30 + splash * 90} ry={6 + splash * 10} fill="none" stroke="#c98b2e" strokeWidth={4} opacity={1 - splash} />
          )}
          <text x={600} y={600} fontFamily={FONT.sans} fontSize={32} fill="#e0a24a" opacity={prog(L, 1.0, 1.6)}>糖蜜</text>
          <text x={600} y={640} fontFamily={FONT.sans} fontSize={26} fill="#a88d6a" opacity={prog(L, 1.2, 1.8)}>制糖副产物</text>
          <g opacity={prog(L, 0.2, 0.9)}>
            <Tank L={L} cells={cells} />
          </g>
        </g>

        {/* ── 整颗卖 / 拆开卖 ── */}
        <g opacity={Math.min(whole, part2)} transform="translate(540 450) scale(1.2) translate(-540 -450)">
          {/* 中央：一个酵母细胞 */}
          <g transform={`translate(540 520)`}>
            {crack <= 0 ? (
              <YeastCell x={0} y={0} r={120} t={L} seed={7} />
            ) : (
              <>
                <g transform={`translate(${-crack * 60} ${crack * 20}) rotate(${-crack * 12})`}>
                  <clipPath id="halfL"><rect x={-200} y={-200} width={200} height={400} /></clipPath>
                  <g clipPath="url(#halfL)"><YeastCell x={0} y={0} r={120} t={L} seed={7} /></g>
                </g>
                <g transform={`translate(${crack * 60} ${crack * 20}) rotate(${crack * 12})`}>
                  <clipPath id="halfR"><rect x={0} y={-200} width={200} height={400} /></clipPath>
                  <g clipPath="url(#halfR)"><YeastCell x={0} y={0} r={120} t={L} seed={7} /></g>
                </g>
                {Array.from({ length: 30 }).map((_, i) => {
                  const a = rand(i) * Math.PI * 2;
                  const d = crack * (60 + rand(i + 5) * 220);
                  return <circle key={i} cx={Math.cos(a) * d * 0.6 + crack * 120} cy={Math.sin(a) * d * 0.5 + crack * 160} r={3 + rand(i + 3) * 4}
                    fill="#f2c56a" opacity={(1 - prog(crack, 0.7, 1)) * 0.9 + 0.1} />;
                })}
              </>
            )}
          </g>
          {/* 左：整颗卖 */}
          <g opacity={whole}>
            <path d="M 480 620 Q 380 700 340 830" stroke="rgba(242,181,68,0.6)" strokeWidth={4} fill="none" strokeDasharray="10 10" strokeDashoffset={-L * 30} />
            <g transform="translate(270 920)">{I.bun}</g>
            <g transform="translate(400 930)">{I.bottle}</g>
            <text x={335} y={1060} textAnchor="middle" fontFamily={FONT.serif} fontWeight={900} fontSize={46} fill="#f8eedc">整颗卖</text>
            <text x={335} y={1110} textAnchor="middle" fontFamily={FONT.sans} fontSize={30} fill="#bda98a">面包酵母 · 酿酒酵母</text>
          </g>
          {/* 右：拆开卖 */}
          <g opacity={split}>
            <path d="M 600 620 Q 700 700 740 830" stroke="rgba(242,181,68,0.6)" strokeWidth={4} fill="none" strokeDasharray="10 10" strokeDashoffset={-L * 30} />
            <g transform="translate(745 925) scale(1.3)">{I.soup}</g>
            <text x={745} y={1060} textAnchor="middle" fontFamily={FONT.serif} fontWeight={900} fontSize={46} fill="#f8eedc">拆开卖</text>
            <text x={745} y={1110} textAnchor="middle" fontFamily={FONT.sans} fontSize={30} fill="#bda98a">酵母抽提物 · 提鲜</text>
          </g>
        </g>

        {/* ── 一个细胞，很多门生意 ── */}
        {net > 0 && (
          <g opacity={net}>
            <YeastCell x={540} y={760} r={95} t={L} seed={7} />
            {nodes.map((nd, i) => {
              const a = -Math.PI / 2 + (i / nodes.length) * Math.PI * 2;
              const R = 330;
              const x = 540 + Math.cos(a) * R;
              const y = 760 + Math.sin(a) * R * 0.95;
              const p = prog(L, 13.6 + i * 0.2, 14.2 + i * 0.2);
              return (
                <g key={nd.label}>
                  <line x1={540 + Math.cos(a) * 110} y1={760 + Math.sin(a) * 105} x2={540 + Math.cos(a) * (110 + (R - 210) * p)}
                    y2={760 + Math.sin(a) * (105 + (R * 0.95 - 205) * p)} stroke="rgba(242,181,68,0.5)" strokeWidth={3} />
                  <Node x={x} y={y - 20} label={nd.label} p={p} icon={nd.icon} />
                </g>
              );
            })}
          </g>
        )}
      </svg>
    </AbsoluteFill>
  );
};

export const _t = tween;
