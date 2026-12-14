import React from 'react';
import {AbsoluteFill, Audio, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Easing} from 'remotion';
import {FONT, ensureFonts} from '../lib/fonts';
import {SAFE_AREA} from '../lib/presets';
import {SafeAreaOverlay} from '../lib/SafeAreaOverlay';

// 云端渲染链路自检片（不是作品）：验证中文字体、动画、音频混流、安全区。
export const PipelineCheck: React.FC<{showSafeArea: boolean}> = ({showSafeArea}) => {
  ensureFonts();
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const rise = spring({frame, fps, config: {damping: 200}});
  const value = interpolate(frame, [15, 75], [0, 1505.6], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  return (
    <AbsoluteFill style={{background: 'radial-gradient(120% 80% at 50% 30%, #1d2630 0%, #0a0d11 70%)'}}>
      <Audio src={staticFile('audio/pipeline-check.wav')} />
      <div style={{position: 'absolute', left: SAFE_AREA.left + 20, top: 560, width: 780, transform: `translateY(${(1 - rise) * 40}px)`, opacity: rise}}>
        <div style={{fontFamily: FONT.serif, fontWeight: 700, fontSize: 64, color: '#e9e2d0', letterSpacing: 2}}>云端渲染链路自检</div>
        <div style={{fontFamily: FONT.sans, fontWeight: 900, fontSize: 168, color: '#f4c76b', marginTop: 40, fontVariantNumeric: 'tabular-nums'}}>
          {value.toFixed(1)}
          <span style={{fontSize: 56, fontWeight: 700, color: '#e9e2d0', marginLeft: 16}}>亿元</span>
        </div>
        <div style={{fontFamily: FONT.sans, fontWeight: 400, fontSize: 30, color: 'rgba(233,226,208,0.6)', marginTop: 24}}>示例数字，仅用于测试字体与动画</div>
      </div>
      <div style={{position: 'absolute', left: SAFE_AREA.left + 20, top: 1290, width: 780, fontFamily: FONT.sans, fontWeight: 700, fontSize: 56, color: '#fff', opacity: interpolate(frame, [60, 75], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>
        字幕基线位置 · 两行以内
      </div>
      <SafeAreaOverlay show={showSafeArea} />
    </AbsoluteFill>
  );
};
