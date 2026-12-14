import React from 'react';
import {Audio, Sequence, staticFile, useVideoConfig} from 'remotion';
import type {SoundPlan} from './types';
import {busEnvelope, dbToGain, layerFade} from './envelope';

/**
 * 按声音设计方案放置音频。
 * - mode="master"（默认，用于正式渲染）：只播放 FFmpeg 混音器输出的 plan.master，响度/真峰值已标准化。
 * - mode="layers"（用于 Studio 预览与对画面）：逐层播放 BGM/环境音/音效，带淡入淡出、避让、静默。
 * 先运行 scripts/audio/stage_assets.py 生成带 src 的方案（素材复制到 public/audio/lib/）。
 */
export const AudioTimeline: React.FC<{plan: SoundPlan; mode?: 'master' | 'layers'}> = ({plan, mode = 'master'}) => {
  const {fps} = useVideoConfig();
  if (mode === 'master') {
    if (!plan.master) throw new Error('AudioTimeline: plan.master 不存在，请先运行 audiokit.py mix 并用 stage_assets.py 登记');
    return <Audio src={staticFile(plan.master)} />;
  }
  return (
    <>
      {plan.layers.map((L, i) => {
        if (!L.src) throw new Error(`AudioTimeline: 第 ${i} 层 ${L.asset} 缺少 src，请先运行 stage_assets.py`);
        const from = Math.round(L.start * fps);
        const len = L.duration ?? 600;
        const gain = dbToGain(L.gain_db ?? 0);
        return (
          <Sequence key={i} from={from} durationInFrames={Math.max(1, Math.round(len * fps))} layout="none" name={`${L.type}:${L.asset}`}>
            <Audio
              src={staticFile(L.src)}
              trimBefore={Math.round((L.src_in ?? 0) * fps)}
              loop={L.loop}
              volume={(f) => {
                const t = f / fps;
                return Math.min(1, gain * layerFade(L, t, len) * busEnvelope(L.type, L.start + t, plan.duck, plan.silence));
              }}
            />
          </Sequence>
        );
      })}
    </>
  );
};
