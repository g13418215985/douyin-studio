import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {FONT, ensureFonts} from '../lib/fonts';
import {SAFE_AREA} from '../lib/presets';
import {AudioTimeline, useBeatPulse, type BeatGrid, type SoundPlan} from '../lib/audio';

// 音频系统自检片（不是作品）：验证 AudioTimeline 主混音/分层两种模式、BeatSync 节拍脉冲、音效 cue 与画面同步。
export type AudioSystemCheckProps = {plan: SoundPlan; grid: BeatGrid; mode: 'master' | 'layers'};

export const AudioSystemCheck: React.FC<AudioSystemCheckProps> = ({plan, grid, mode}) => {
  ensureFonts();
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const bgm = plan.layers.find((l) => l.type === 'bgm');
  const pulse = useBeatPulse(grid, {offset: bgm?.start ?? 0, srcIn: bgm?.src_in ?? 0});
  const cues = plan.layers.filter((l) => l.type === 'sfx');
  const active = cues.filter((c) => t >= c.start && t < c.start + 0.6);
  const inSilence = (plan.silence ?? []).some((s) => t >= s.start && t < s.end);
  return (
    <AbsoluteFill style={{background: '#0b0e12'}}>
      <AudioTimeline plan={plan} mode={mode} />
      <div style={{position: 'absolute', left: SAFE_AREA.left + 20, top: 300, fontFamily: FONT.serif, fontSize: 60, color: '#e9e2d0'}}>音频系统自检</div>
      <div style={{position: 'absolute', left: SAFE_AREA.left + 20, top: 390, fontFamily: FONT.sans, fontSize: 30, color: 'rgba(233,226,208,0.6)'}}>
        {mode === 'master' ? '主混音（已响度标准化）' : '分层预览'} · {t.toFixed(1)}s
      </div>
      {/* 节拍脉冲：圆环随强拍轻微扩张 */}
      <div style={{position: 'absolute', left: 540 - 160, top: 760, width: 320, height: 320, borderRadius: '50%',
        border: `3px solid rgba(244,199,107,${0.25 + 0.6 * pulse})`, transform: `scale(${1 + 0.12 * pulse})`}} />
      <div style={{position: 'absolute', width: '100%', top: 890, textAlign: 'center', fontFamily: FONT.sans, fontWeight: 700, fontSize: 44, color: inSilence ? '#7fb3ff' : '#f4c76b'}}>
        {inSilence ? '静默' : `${grid.bpm_estimate} BPM`}
      </div>
      <div style={{position: 'absolute', left: SAFE_AREA.left + 20, top: 1250, width: 800, fontFamily: FONT.sans, fontSize: 40, color: '#fff', minHeight: 60}}>
        {active.map((c) => `▶ ${c.event ?? 'sfx'}`).join('  ')}
      </div>
      {/* 时间轴条：音效 cue 位置 */}
      <div style={{position: 'absolute', left: SAFE_AREA.left + 20, top: 1360, width: 800, height: 6, background: 'rgba(255,255,255,0.15)'}}>
        {cues.map((c, i) => <div key={i} style={{position: 'absolute', left: (c.start / plan.duration) * 800 - 3, top: -10, width: 6, height: 26, background: '#f4c76b'}} />)}
        <div style={{position: 'absolute', left: interpolate(t, [0, plan.duration], [0, 800]), top: -16, width: 2, height: 38, background: '#fff'}} />
      </div>
    </AbsoluteFill>
  );
};
