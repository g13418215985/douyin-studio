// S7 结尾：清晨蒸笼揭盖 → 回到开场的面盆（循环式结尾）→ 片尾信息
import React from "react";
import { AbsoluteFill } from "remotion";
import { Kitchen } from "../../lib/visual/Kitchen";
import { prog, ease, lerp, tween } from "../../lib/core";
import { FONT } from "../../lib/theme";

export const S7Ending: React.FC<{ L: number }> = ({ L }) => {
  const enter = ease.out(prog(L, 0, 1.0));
  const lid = ease.inOut(prog(L, 0.8, 2.8));
  const toBowl = ease.inOut(prog(L, 7.4, 8.6));
  const rise = tween(L, 8.2, 14.5, 0.1, 0.95, ease.inOutSine);
  const camA = lerp(1.18, 1.1, prog(L, 0, 7.6));
  const camB = lerp(1.45, 1.25, ease.out(prog(L, 7.6, 14.8)));
  const endCard = ease.inOut(prog(L, 14.8, 15.8));
  return (
    <AbsoluteFill style={{ background: "#1c130c", opacity: enter }}>
      <AbsoluteFill style={{ opacity: 1 - toBowl, transform: `translateY(-120px) scale(${camA})`, transformOrigin: "540px 1000px" }}>
        <Kitchen t={L} rise={0.5} warmth={1} steamer={lid} bowl={false} dust />
      </AbsoluteFill>
      <AbsoluteFill style={{ opacity: toBowl, transform: `translateY(-170px) scale(${camB})`, transformOrigin: "540px 1000px" }}>
        <Kitchen t={L + 20} rise={rise} warmth={1} dimples={16} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0) 58%, rgba(12,7,3,0.75) 72%, rgba(12,7,3,0.88) 100%)" }} />
      {/* 片尾 */}
      <AbsoluteFill style={{ background: `rgba(10,7,4,${0.82 * endCard})` }} />
      <AbsoluteFill style={{ opacity: endCard, alignItems: "center", justifyContent: "center", paddingBottom: 260 }}>
        <div style={{ fontFamily: FONT.sans, fontSize: 32, color: "#d9c6a5", letterSpacing: "0.3em" }}>每天认识一家上市公司</div>
        <div style={{ fontFamily: FONT.serif, fontWeight: 900, fontSize: 118, color: "#fbf3e4", marginTop: 26, letterSpacing: "0.12em",
          transform: `translateY(${lerp(16, 0, endCard)}px)` }}>安琪酵母</div>
        <div style={{ fontFamily: FONT.sans, fontSize: 36, color: "#f2b544", marginTop: 14, letterSpacing: "0.2em" }}>600298.SH</div>
        <div style={{ width: 120, height: 2, background: "rgba(242,181,68,0.6)", margin: "46px 0 34px" }} />
        <div style={{ fontFamily: FONT.sans, fontSize: 28, color: "#a99a83", textAlign: "center", lineHeight: "46px" }}>
          内容依据公司年报、季报及公开资料整理<br />券商观点仅代表其机构看法 · 不构成投资建议
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
