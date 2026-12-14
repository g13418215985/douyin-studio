import React from 'react';
import {AbsoluteFill} from 'remotion';
import {SAFE_AREA, UI_OCCLUSION} from './presets';

// 仅用于预览与 QA：显示抖音界面遮挡区与核心安全区。成片渲染时 show=false。
export const SafeAreaOverlay: React.FC<{show?: boolean}> = ({show = false}) => {
  if (!show) return null;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {UI_OCCLUSION.map((r) => (
        <div key={r.name} style={{position: 'absolute', left: r.x, top: r.y, width: r.w, height: r.h, background: 'rgba(255,40,40,0.28)'}} />
      ))}
      <div
        style={{
          position: 'absolute',
          left: SAFE_AREA.left,
          top: SAFE_AREA.top,
          width: SAFE_AREA.right - SAFE_AREA.left,
          height: SAFE_AREA.bottom - SAFE_AREA.top,
          border: '3px dashed rgba(80,255,160,0.8)',
        }}
      />
    </AbsoluteFill>
  );
};
