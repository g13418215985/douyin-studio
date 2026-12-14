import React from 'react';
import {Composition, Folder} from 'remotion';
import {VERTICAL} from './lib/presets';
import {PipelineCheck} from './compositions/PipelineCheck';

// 每期作品在 src/episodes/<期目录>/ 下实现，并在此注册到对应 Folder。不得修改已发布作品的组件行为。
export const Root: React.FC = () => (
  <>
    <Folder name="system">
      <Composition id="PipelineCheck" component={PipelineCheck} durationInFrames={120} {...VERTICAL} defaultProps={{showSafeArea: false}} />
    </Folder>
  </>
);
