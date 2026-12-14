// 胶片颗粒、暗角、栏目角标、安全区参考线
import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { FONT, SAFE } from "./theme";

/** 胶片颗粒：6 张预生成灰度噪声循环（远比逐帧 feTurbulence 便宜） */
export const Grain: React.FC<{ opacity?: number }> = ({ opacity = 0.07 }) => {
  const f = useCurrentFrame();
  const i = f % 6; // 每帧更新：隔帧更新会在静止画面上形成 15fps 的“卡顿感”
  return (
    <AbsoluteFill style={{ mixBlendMode: "overlay", opacity, pointerEvents: "none" }}>
      <Img src={staticFile(`grain_${i}.png`)} style={{ width: "100%", height: "100%", imageRendering: "pixelated" }} />
    </AbsoluteFill>
  );
};

export const Vignette: React.FC<{ strength?: number; color?: string }> = ({ strength = 0.55, color = "0,0,0" }) => (
  <AbsoluteFill
    style={{
      background: `radial-gradient(ellipse 75% 60% at 50% 45%, rgba(${color},0) 55%, rgba(${color},${strength}) 100%)`,
      pointerEvents: "none",
    }}
  />
);

/** 栏目角标：小而克制，位于状态栏下方 */
export const SeriesBadge: React.FC<{ series: string; name: string; color: string; opacity: number }> = ({
  series, name, color, opacity,
}) => (
  <div
    style={{
      position: "absolute", left: SAFE.left + 8, top: 196, fontFamily: FONT.sans, fontSize: 28,
      color, opacity, letterSpacing: "0.12em", display: "flex", alignItems: "center", gap: 14,
    }}
  >
    <span style={{ width: 4, height: 28, background: color, display: "inline-block", opacity: 0.8 }} />
    <span>{series}</span>
    <span style={{ opacity: 0.6 }}>·</span>
    <span style={{ fontWeight: 700 }}>{name}</span>
  </div>
);

/** 抖音 UI 遮挡区域参考（仅用于验收预览，不进成片） */
export const SafeAreaGuide: React.FC = () => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 170, background: "rgba(255,0,0,0.25)" }} />
    <div style={{ position: "absolute", left: 0, right: 0, top: 1540, bottom: 0, background: "rgba(255,0,0,0.25)" }} />
    <div style={{ position: "absolute", left: 930, right: 0, top: 800, height: 760, background: "rgba(255,0,0,0.25)" }} />
    <div
      style={{
        position: "absolute", left: SAFE.left, top: SAFE.top, width: SAFE.right - SAFE.left,
        height: SAFE.bottom - SAFE.top, border: "3px dashed rgba(0,255,0,0.6)",
      }}
    />
  </AbsoluteFill>
);
