import React from 'react';
import {Composition, Folder} from 'remotion';
import {VERTICAL} from './lib/presets';
import {PipelineCheck} from './compositions/PipelineCheck';
import {AudioSystemCheck} from './compositions/AudioSystemCheck';
import type {AudioSystemCheckProps} from './compositions/AudioSystemCheck';

// 每期作品在 src/episodes/<期目录>/ 下实现，并在此注册到对应 Folder。不得修改已发布作品的组件行为。
export const Root: React.FC = () => (
  <>
    <Folder name="system">
      <Composition id="PipelineCheck" component={PipelineCheck} durationInFrames={120} {...VERTICAL} defaultProps={{showSafeArea: false}} />
      {/* 音频自检：props 由 tests/render_audio_check.sh 通过 --props 传入（plan 与节拍网格） */}
      <Composition id="AudioSystemCheck" component={AudioSystemCheck} durationInFrames={600} {...VERTICAL}
        defaultProps={{mode: 'master', plan: {duration: 20, layers: []}, grid: {bpm_estimate: 0, beats: [], downbeats: []}} as AudioSystemCheckProps}
        calculateMetadata={({props}) => ({durationInFrames: Math.round(props.plan.duration * VERTICAL.fps)})} />
    </Folder>
  </>
);
