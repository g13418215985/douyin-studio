/**
 * Globe —— 正射投影地球 / 区域地图（同一组件，靠 scale 连续过渡：区域地图 → 地球）
 * 合规说明：只绘制陆地轮廓，不绘制国界线（避免“问题地图”风险）；海外点位只到国家级“示意位置”。
 * 数据：world-atlas（Natural Earth，公共领域）
 */
import React, { useMemo } from "react";
import { geoOrthographic, geoPath, geoGraticule10, geoInterpolate, geoDistance } from "d3-geo";
import { feature } from "topojson-client";
import land50 from "world-atlas/land-50m.json";
import land110 from "world-atlas/land-110m.json";
import { FONT } from "../theme";
import { rand } from "../core";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const L50 = feature(land50 as any, (land50 as any).objects.land);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const L110 = feature(land110 as any, (land110 as any).objects.land);

export type GeoPoint = { name: string; lon: number; lat: number; t: number; label?: boolean; overseas?: boolean };
export type Arc = { from: [number, number]; to: [number, number]; t: number; dur?: number; color?: string; w?: number };

export const Globe: React.FC<{
  time: number;
  center: [number, number]; // [lon, lat]
  scale: number;
  cx?: number;
  cy?: number;
  points?: GeoPoint[];
  arcs?: Arc[];
  showGrid?: number;
  landColor?: string;
  accent?: string;
  pulse?: number; // 0..1 冲击波
  labelSize?: number;
}> = ({ time, center, scale, cx = 540, cy = 760, points = [], arcs = [], showGrid = 1, landColor = "#1d3247", accent = "#f2b544", pulse = 0, labelSize = 30 }) => {
  const proj = geoOrthographic().rotate([-center[0], -center[1]]).scale(scale).translate([cx, cy]).clipAngle(90);
  const path = geoPath(proj);
  const land = scale > 1400 ? L50 : L110;
  const grat = useMemo(() => geoGraticule10(), []);
  const visible = (lon: number, lat: number) => geoDistance([lon, lat], center) < Math.PI / 2 - 0.05;

  return (
    <g>
      <defs>
        <radialGradient id="g-ocean" cx="0.42" cy="0.38" r="0.7">
          <stop offset="0" stopColor="#0f2236" />
          <stop offset="1" stopColor="#060d17" />
        </radialGradient>
        <radialGradient id="g-atmo" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0.86" stopColor="rgba(120,180,255,0)" />
          <stop offset="0.93" stopColor="rgba(120,180,255,0.22)" />
          <stop offset="1" stopColor="rgba(120,180,255,0)" />
        </radialGradient>
      </defs>
      <circle cx={cx} cy={cy} r={scale * 1.08} fill="url(#g-atmo)" />
      <path d={path({ type: "Sphere" }) || ""} fill="url(#g-ocean)" />
      <path d={path(grat) || ""} fill="none" stroke="rgba(140,180,230,0.10)" strokeWidth={1} opacity={showGrid} />
      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
      <path d={path(land as any) || ""} fill={landColor} stroke="rgba(170,200,235,0.35)" strokeWidth={1} />
      {arcs.map((a, i) => {
        const dur = a.dur ?? 1.2;
        const p = Math.max(0, Math.min(1, (time - a.t) / dur));
        if (p <= 0) return null;
        const interp = geoInterpolate(a.from, a.to);
        const tail = Math.max(0, p - 0.55);
        const pts: [number, number][] = [];
        const N = 40;
        for (let k = 0; k <= N; k++) {
          const f = tail + (p - tail) * (k / N);
          const g = interp(f);
          if (!visible(g[0], g[1])) continue;
          const xy = proj(g);
          if (!xy) continue;
          // 弧线抬升：越到中段越“高”
          const lift = Math.sin(f * Math.PI) * scale * 0.06;
          const dx = xy[0] - cx;
          const dy = xy[1] - cy;
          const d = Math.hypot(dx, dy) + 0.001;
          pts.push([xy[0] + (dx / d) * lift, xy[1] + (dy / d) * lift]);
        }
        if (pts.length < 2) return null;
        const fade = 1 - Math.max(0, (time - a.t - dur - 1.2) / 1.0);
        return (
          <polyline key={i} points={pts.map((q) => q.join(",")).join(" ")} fill="none" stroke={a.color ?? accent}
            strokeWidth={a.w ?? 3} strokeLinecap="round" opacity={Math.max(0, fade) * 0.9} />
        );
      })}
      {points.map((pt, i) => {
        if (time < pt.t || !visible(pt.lon, pt.lat)) return null;
        const xy = proj([pt.lon, pt.lat]);
        if (!xy) return null;
        const age = time - pt.t;
        const pop = Math.min(1, age / 0.35);
        const ring = (age % 1.6) / 1.6;
        return (
          <g key={i}>
            <circle cx={xy[0]} cy={xy[1]} r={8 + ring * 34} fill="none" stroke={accent} strokeWidth={2} opacity={(1 - ring) * 0.6} />
            <circle cx={xy[0]} cy={xy[1]} r={9 * pop} fill={accent} />
            {pt.label && (
              <text x={xy[0] + 16} y={xy[1] + 10} fontFamily={FONT.sans} fontSize={labelSize} fill="#f4f6fb" opacity={pop}
                style={{ paintOrder: "stroke", stroke: "rgba(0,0,0,0.6)", strokeWidth: 6 }}>
                {pt.name}
              </text>
            )}
          </g>
        );
      })}
      {pulse > 0 && pulse < 1 && (
        <circle cx={cx} cy={cy} r={scale * (1 + pulse * 0.35)} fill="none" stroke={accent} strokeWidth={4 * (1 - pulse)} opacity={1 - pulse} />
      )}
    </g>
  );
};

/** 生成示意性放射弧线（目的地随机分布在陆地大致区域，仅表达“遍布全球”，不代表具体出口国） */
export const radiateArcs = (from: [number, number], t0: number, count: number, spread = 3.2): Arc[] =>
  Array.from({ length: count }).map((_, i) => ({
    from,
    to: [((from[0] + (rand(i + 1) - 0.5) * 300 + 540) % 360) - 180, -40 + rand(i + 7) * 100] as [number, number],
    t: t0 + rand(i + 3) * spread,
    dur: 1.3,
    w: 2.2,
  }));
