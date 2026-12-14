// S4 规模：一镜到底式拉远 —— 细胞 → 干酵母颗粒 → 一包酵母 → 中国工厂分布 → 地球 → 全球第二 → 国内55%
import React from "react";
import { AbsoluteFill } from "remotion";
import { MicroDefs, YeastCell } from "../../lib/visual/Micro";
import { Globe, GeoPoint, Arc, radiateArcs } from "../../lib/visual/Globe";
import { prog, ease, lerp, tween, rand } from "../../lib/core";
import { FONT } from "../../lib/theme";

const YICHANG: [number, number] = [111.29, 30.7];
const CITIES: GeoPoint[] = [
  { name: "宜昌", lon: 111.29, lat: 30.7, t: 3.6, label: true },
  { name: "柳州", lon: 109.41, lat: 24.33, t: 4.0, label: true },
  { name: "崇左", lon: 107.36, lat: 22.38, t: 4.2 },
  { name: "德宏", lon: 98.58, lat: 24.43, t: 4.4, label: true },
  { name: "普洱", lon: 100.97, lat: 22.79, t: 4.55 },
  { name: "滨州", lon: 118.02, lat: 37.38, t: 4.7, label: true },
  { name: "济宁", lon: 116.59, lat: 35.41, t: 4.85 },
  { name: "赤峰", lon: 118.89, lat: 42.26, t: 5.0, label: true },
  { name: "睢县", lon: 115.07, lat: 34.45, t: 5.15 },
];
const OVERSEAS: GeoPoint[] = [
  { name: "埃及", lon: 31.0, lat: 29.0, t: 6.5, label: true, overseas: true },
  { name: "俄罗斯", lon: 40.0, lat: 54.0, t: 6.8, label: true, overseas: true },
  { name: "印尼（在建）", lon: 110.0, lat: -3.0, t: 7.2, label: true, overseas: true },
];

const Granule: React.FC<{ x: number; y: number; l: number; a: number; s: number }> = ({ x, y, l, a, s }) => (
  <g transform={`translate(${x} ${y}) rotate(${a})`}>
    <rect x={-l / 2} y={-s / 2} width={l} height={s} rx={s / 2} fill="url(#gr-fill)" />
    <rect x={-l / 2 + 4} y={-s / 2 + 3} width={l * 0.7} height={s * 0.25} rx={s * 0.12} fill="rgba(255,240,210,0.35)" />
    {Array.from({ length: 4 }).map((_, i) => (
      <circle key={i} cx={-l / 2 + (i + 0.6) * (l / 4.2)} cy={(rand(x + i) - 0.5) * s * 0.5} r={s * 0.07} fill="rgba(90,55,25,0.5)" />
    ))}
  </g>
);

const GranulePile: React.FC<{ seed?: number; n?: number; w?: number; h?: number; cx?: number; cy?: number; size?: number }> = ({
  seed = 0, n = 60, w = 900, h = 900, cx = 540, cy = 760, size = 1,
}) => (
  <g>
    {Array.from({ length: n }).map((_, i) => (
      <Granule key={i} x={cx + (rand(i + seed) - 0.5) * w} y={cy + (rand(i + seed + 50) - 0.5) * h}
        l={(38 + rand(i + seed + 9) * 34) * size} s={(20 + rand(i + seed + 4) * 6) * size} a={rand(i + seed + 3) * 180} />
    ))}
  </g>
);

const Packet: React.FC = () => (
  <g>
    <defs>
      <linearGradient id="pk-foil" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#8b8f96" />
        <stop offset="0.35" stopColor="#e8eaee" />
        <stop offset="0.55" stopColor="#a9adb5" />
        <stop offset="0.8" stopColor="#d9dce2" />
        <stop offset="1" stopColor="#6f737a" />
      </linearGradient>
    </defs>
    <ellipse cx={540} cy={1170} rx={330} ry={40} fill="rgba(0,0,0,0.5)" />
    {/* 包装主体（通用示意，非任何品牌） */}
    <path d="M 300 420 L 780 420 L 790 1120 L 290 1120 Z" fill="url(#pk-foil)" />
    <path d="M 300 420 L 780 420" stroke="#5f636a" strokeWidth={4} strokeDasharray="14 8" />
    <path d="M 290 1120 L 790 1120" stroke="#5f636a" strokeWidth={4} strokeDasharray="14 8" />
    <rect x={340} y={560} width={400} height={300} rx={18} fill="rgba(25,30,38,0.85)" />
    <text x={540} y={680} textAnchor="middle" fontFamily={FONT.serif} fontWeight={900} fontSize={68} fill="#f2b544">干酵母</text>
    <text x={540} y={770} textAnchor="middle" fontFamily={FONT.sans} fontSize={40} fill="#e8eaee" letterSpacing="0.2em">5 g</text>
    <text x={540} y={830} textAnchor="middle" fontFamily={FONT.sans} fontSize={24} fill="#9aa3b0">通用包装 · 示意</text>
    {/* 撕口洒出的颗粒 */}
    <g>
      {Array.from({ length: 26 }).map((_, i) => (
        <Granule key={i} x={760 + rand(i + 77) * 180} y={1080 + rand(i + 88) * 90} l={26 + rand(i) * 18} s={9} a={rand(i + 5) * 180} />
      ))}
    </g>
  </g>
);

export const S4Scale: React.FC<{ L: number }> = ({ L }) => {
  // 各阶段“拉远-溶解”：每层从放大状态缩小到正常，下一层从更大处接替
  const st = (a: number, b: number) => ({ p: prog(L, a, b), on: L >= a - 0.01 && L < b + 1.5 });
  const cell = st(0, 1.4);
  const gran = st(0.8, 2.4);
  const pack = st(1.9, 3.5);
  const cellO = Math.min(prog(L, 0, 0.5), 1 - prog(L, 1.0, 1.5));
  const granO = Math.min(prog(L, 0.8, 1.2), 1 - prog(L, 2.1, 2.6));
  const packO = Math.min(prog(L, 1.9, 2.3), 1 - prog(L, 3.2, 3.8));

  // 地图/地球：投影 scale 连续变化（区域地图 → 地球）
  const mapIn = prog(L, 3.0, 3.6);
  const gScale = (() => {
    if (L < 5.8) return tween(L, 3.0, 5.8, 3600, 2700, ease.out);
    if (L < 8.4) return tween(L, 5.8, 8.2, 2700, 560, ease.inOut);
    if (L < 12.3) return tween(L, 8.4, 12.3, 560, 500, ease.linear);
    return tween(L, 12.3, 13.3, 500, 430, ease.inOut);
  })();
  const lon = L < 5.8 ? 108 : L < 8.4 ? tween(L, 5.8, 8.2, 108, 82, ease.inOut) : 82 - (L - 8.4) * 2.5;
  const lat = L < 5.8 ? 32 : tween(L, 5.8, 8.2, 32, 28, ease.inOut);
  const gcy = 780;
  const globeO = mapIn * (1 - prog(L, 12.2, 12.9));
  const arcs: Arc[] = [
    { from: YICHANG, to: [31, 29], t: 6.4, dur: 1.4, w: 4 },
    { from: YICHANG, to: [40, 54], t: 6.7, dur: 1.4, w: 4 },
    { from: YICHANG, to: [110, -3], t: 7.1, dur: 1.2, w: 3, color: "rgba(242,181,68,0.6)" },
    ...radiateArcs(YICHANG, 8.6, 34, 2.8),
  ];
  const pulse = prog(L, 8.57, 10.2);

  // 全球前三（公司年报口径：乐斯福、安琪、英联马利，CR3>70%）
  const podIn = prog(L, 12.6, 13.4);
  const podOut = 1 - prog(L, 15.9, 16.4);
  // 国内 55%
  const ringIn = prog(L, 16.3, 16.8);
  const ringP = ease.out(prog(L, 16.6, 18.4)) * 0.55;

  return (
    <AbsoluteFill style={{ background: "#03070d" }}>
      <svg width={1080} height={1920}>
        <MicroDefs />
        <defs>
          <linearGradient id="gr-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#d9b27a" />
            <stop offset="1" stopColor="#8c6236" />
          </linearGradient>
        </defs>
        {cell.on && (
          <g opacity={cellO} transform={`translate(540 760) scale(${lerp(1.1, 0.25, ease.in(cell.p))}) translate(-540 -760)`}>
            <YeastCell x={540} y={760} r={200} t={L} seed={4} />
          </g>
        )}
        {gran.on && (
          <g opacity={granO} transform={`translate(540 760) scale(${lerp(3.2, 0.7, ease.inOut(gran.p))}) translate(-540 -760)`}>
            <g opacity={0.45}><GranulePile n={160} w={1200} h={1500} seed={500} size={0.7} /></g>
            <GranulePile n={110} w={1100} h={1300} />
            <GranulePile n={40} w={760} h={860} seed={200} size={1.25} />
          </g>
        )}
        {pack.on && (
          <g opacity={packO} transform={`translate(540 760) scale(${lerp(2.4, 0.75, ease.inOut(pack.p))}) translate(-540 -760)`}>
            <Packet />
          </g>
        )}
        {L > 2.9 && globeO > 0 && (
          <g opacity={globeO}>
            <Globe time={L} center={[lon, lat]} scale={gScale} cy={gcy} points={[...CITIES, ...OVERSEAS]} arcs={arcs}
              pulse={pulse} showGrid={prog(L, 6, 8)} labelSize={L < 6 ? 32 : 30} />
            <text x={1000} y={262} textAnchor="end" fontFamily={FONT.sans} fontSize={24} fill="#7f8ea3"
              opacity={prog(L, 8.8, 9.4) * (1 - prog(L, 12.2, 12.5))}>线路为示意，不代表具体出口国</text>
            <text x={1000} y={262} textAnchor="end" fontFamily={FONT.sans} fontSize={24} fill="#7f8ea3"
              opacity={prog(L, 3.6, 4.2) * (1 - prog(L, 8.4, 8.8))}>图中为年报列出的部分工厂城市 · 海外为国家级示意</text>
          </g>
        )}
        {podIn > 0 && podOut > 0 && (
          <g opacity={Math.min(podIn, podOut)}>
            <text x={540} y={690} textAnchor="middle" fontFamily={FONT.sans} fontSize={36} fill="#9fb0c8" letterSpacing="0.1em">
              全球酵母行业前三 · 合计占比超 70%
            </text>
            {[
              { rank: 2, name: "安琪", c: "中国", x: 250, h: 240, hl: true },
              { rank: 1, name: "乐斯福", c: "法国", x: 540, h: 320, hl: false },
              { rank: 3, name: "英联马利", c: "英国", x: 830, h: 180, hl: false },
            ].map((b, i) => {
              const grow = ease.outBack(prog(L, 12.8 + i * 0.15, 13.6 + i * 0.15));
              const h = b.h * grow;
              const base = 1180;
              return (
                <g key={b.name}>
                  <rect x={b.x - 120} y={base - h} width={240} height={h} rx={10}
                    fill={b.hl ? "#f2b544" : "rgba(160,180,205,0.25)"} />
                  <text x={b.x} y={base - h + 80} textAnchor="middle" fontFamily={FONT.serif} fontWeight={900} fontSize={72}
                    fill={b.hl ? "#1a1205" : "#dfe6f0"} opacity={grow}>{b.rank}</text>
                  <text x={b.x} y={base - h - 60} textAnchor="middle" fontFamily={FONT.sans} fontWeight={700} fontSize={b.hl ? 50 : 42}
                    fill={b.hl ? "#f2b544" : "#e8edf5"} opacity={grow}>{b.name}</text>
                  <text x={b.x} y={base - h - 18} textAnchor="middle" fontFamily={FONT.sans} fontSize={28} fill="#9fb0c8" opacity={grow}>{b.c}</text>
                </g>
              );
            })}
            <text x={540} y={1232} textAnchor="middle" fontFamily={FONT.sans} fontSize={24} fill="#7f8ea3">台阶高度仅表示名次，不代表份额</text>
          </g>
        )}
        {ringIn > 0 && (
          <g opacity={ringIn * (1 - prog(L, 19.4, 20))}>
            <circle cx={540} cy={820} r={270} fill="none" stroke="rgba(160,180,205,0.18)" strokeWidth={44} />
            <circle cx={540} cy={820} r={270} fill="none" stroke="#f2b544" strokeWidth={44} pathLength={1}
              strokeDasharray={`${ringP} 1`} transform="rotate(-90 540 820)" strokeLinecap="butt" />
            <text x={540} y={800} textAnchor="middle" fontFamily={FONT.serif} fontWeight={900} fontSize={64} fill="#f4f6fb">中国市场</text>
            <text x={540} y={870} textAnchor="middle" fontFamily={FONT.sans} fontSize={34} fill="#9fb0c8">酵母产品占比</text>
          </g>
        )}
      </svg>
    </AbsoluteFill>
  );
};
