import React from "react";
import { Composition, Still } from "remotion";
import { EP001, EP001Preview } from "./episodes/ep001/Episode";
import { EP001Cover } from "./episodes/ep001/Cover";
import cues from "./episodes/ep001/cues.json";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="EP001" component={EP001} durationInFrames={cues.duration * cues.fps} fps={cues.fps} width={1080} height={1920} />
    <Composition id="EP001-SafeArea" component={EP001Preview} durationInFrames={cues.duration * cues.fps} fps={cues.fps} width={1080} height={1920} />
    <Still id="EP001-Cover" component={EP001Cover} width={1080} height={1920} />
  </>
);
