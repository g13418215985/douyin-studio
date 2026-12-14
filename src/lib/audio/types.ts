// 声音设计方案（sound_plan.json）的类型。与 scripts/audio/audiokit.py 使用同一份 JSON，时间单位均为秒。
export type LayerType = 'bgm' | 'ambience' | 'sfx';

export type SoundLayer = {
  type: LayerType;
  asset: string; // AUDIO_INDEX.json 中的 id，或文件路径
  src?: string; // 由 stage_assets.py 写入：相对 public/ 的路径，供 staticFile() 使用
  start: number; // 在成片时间轴上的开始时间
  duration?: number; // 省略=播放到素材结束
  src_in?: number; // 从素材第几秒开始
  gain_db?: number;
  fade_in?: number;
  fade_out?: number;
  pan?: number; // 仅混音器生效；Remotion 预览不支持声像
  loop?: boolean;
  loop_xfade?: number;
  role?: string; // 叙事作用，如 "开场悬念"、"财务段稳定节奏"
  event?: string;
};

export type EnvelopeEvent = {start: number; end: number; depth_db?: number; ramp?: number; targets?: LayerType[]};

export type SoundPlan = {
  duration: number;
  layers: SoundLayer[];
  duck?: EnvelopeEvent[]; // 关键字幕/画面时压低 BGM
  silence?: EnvelopeEvent[]; // 情绪节点的短暂静默
  target?: {lufs?: number; true_peak?: number};
  master_fade_in?: number;
  master_fade_out?: number;
  master?: string; // 混音器输出（相对 public/），存在时成片只播放这一条
};

export type BeatGrid = {bpm_estimate: number; beats: number[]; downbeats: number[]; energy_changes?: {t: number; delta_db: number}[]; climax_window?: [number, number]};
