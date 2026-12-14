// 封面：单一视觉焦点（发起来的面团）+ 两行大字；文字位于 3:4 主页裁切区（y 240–1680）内
import React from "react";
import { AbsoluteFill } from "remotion";
import { Kitchen } from "../../lib/visual/Kitchen";
import { Grain, Vignette } from "../../lib/Overlays";
import { FONT } from "../../lib/theme";

export const EP001Cover: React.FC = () => (
  <AbsoluteFill style={{ background: "#21160f" }}>
    <AbsoluteFill style={{ transform: "translateY(170px) scale(1.45)", transformOrigin: "540px 1000px" }}>
      <Kitchen t={3} rise={0.9} warmth={1} dimples={14} dust={false} />
    </AbsoluteFill>
    <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(14,8,3,0.85) 0%, rgba(14,8,3,0.55) 38%, rgba(14,8,3,0) 55%)" }} />
    <Vignette strength={0.5} />
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 330 }}>
      <div style={{ fontFamily: FONT.sans, fontSize: 40, color: "#d9c6a5", letterSpacing: "0.35em" }}>每天认识一家上市公司</div>
      <div style={{ fontFamily: FONT.serif, fontWeight: 900, fontSize: 190, color: "#fbf3e4", lineHeight: "220px", marginTop: 40,
        textShadow: "0 6px 30px rgba(0,0,0,0.6)" }}>
        全球<span style={{ color: "#f2b544" }}>1/5</span>
      </div>
      <div style={{ fontFamily: FONT.serif, fontWeight: 900, fontSize: 150, color: "#fbf3e4", lineHeight: "190px",
        textShadow: "0 6px 30px rgba(0,0,0,0.6)" }}>的酵母</div>
      <div style={{ fontFamily: FONT.sans, fontWeight: 700, fontSize: 62, color: "#f2b544", marginTop: 34, letterSpacing: "0.12em" }}>
        出自湖北宜昌一家公司
      </div>
    </AbsoluteFill>
    <Grain opacity={0.05} />
  </AbsoluteFill>
);
