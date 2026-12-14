import React from "react";
import { AbsoluteFill } from "remotion";
import cues from "./cues.json";
import { useSec, prog } from "../../lib/core";
import { PALETTES, Palette } from "../../lib/theme";
import { SubtitleTrack, SubCue } from "../../lib/Subtitles";
import { Grain, Vignette, SeriesBadge, SafeAreaGuide } from "../../lib/Overlays";
import { S1Hook, S2Micro } from "./S1S2";
import { S3History } from "./S3History";
import { S4Scale } from "./S4Scale";
import { S5Model } from "./S5Model";
import { S6Finance } from "./S6Finance";
import { S7Ending } from "./S7Ending";

const sc = Object.fromEntries(cues.scenes.map((s) => [s.id, s]));
const paletteAt = (t: number): Palette => {
  if (t < sc.micro.start) return PALETTES.warm;
  if (t < sc.history.start) return PALETTES.micro;
  if (t < sc.scale.start) return PALETTES.ink;
  if (t < sc.model.start) return PALETTES.night;
  if (t < sc.finance.start) return PALETTES.warm;
  if (t < sc.ending.start) return PALETTES.editorial;
  return PALETTES.warm;
};

/** 场景挂载：在 [start-pre, end+post] 内渲染，避免无用帧开销 */
const On: React.FC<{ t: number; a: number; b: number; children: React.ReactNode; fadeIn?: number }> = ({ t, a, b, children, fadeIn = 0 }) => {
  if (t < a || t >= b) return null;
  const o = fadeIn > 0 ? prog(t, a, a + fadeIn) : 1;
  // 全程缓慢推镜（约 3%/场景）：避免图表停留、片尾等“完全静止”的画面在手机上被感知为卡顿
  const drift = 1 + 0.03 * prog(t, a, b);
  return <AbsoluteFill style={{ opacity: o, transform: `scale(${drift})`, transformOrigin: "50% 42%" }}>{children}</AbsoluteFill>;
};

export const EP001: React.FC = () => {
  const t = useSec();
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <On t={t} a={0} b={sc.micro.start}><S1Hook t={t} /></On>
      <On t={t} a={sc.micro.start} b={sc.history.start + 0.01}><S2Micro L={t - sc.micro.start} /></On>
      <On t={t} a={sc.history.start} b={sc.scale.start + 0.01} fadeIn={0.5}><S3History L={t - sc.history.start} /></On>
      <On t={t} a={sc.scale.start} b={sc.model.start + 0.01}><S4Scale L={t - sc.scale.start} /></On>
      <On t={t} a={sc.model.start} b={sc.finance.start + 0.7}><S5Model L={t - sc.model.start} /></On>
      <On t={t} a={sc.finance.start} b={sc.ending.start + 0.01}><S6Finance L={t - sc.finance.start} /></On>
      <On t={t} a={sc.ending.start} b={cues.duration}><S7Ending L={t - sc.ending.start} /></On>
      <Vignette strength={0.45} />
      <Grain opacity={0.06} />
      <SeriesBadge series="每天认识一家上市公司" name="安琪酵母" color={paletteAt(t).sub}
        opacity={Math.min(prog(t, 4.5, 5.5), 1 - prog(t, 114, 115)) * 0.9} />
      <SubtitleTrack cues={cues.subtitles as SubCue[]} palette={paletteAt} />
    </AbsoluteFill>
  );
};

export const EP001Preview: React.FC = () => (
  <AbsoluteFill>
    <EP001 />
    <SafeAreaGuide />
  </AbsoluteFill>
);
