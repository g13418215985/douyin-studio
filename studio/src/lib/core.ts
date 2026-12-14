// 核心时间与缓动工具 —— 所有镜头统一以“秒”为单位思考，避免帧数换算出错。
import { useCurrentFrame, useVideoConfig } from "remotion";

export const useSec = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  return f / fps;
};

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
/** t 在 [a,b] 中的进度 0..1 */
export const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

export const ease = {
  linear: (x: number) => x,
  inOut: (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
  out: (x: number) => 1 - Math.pow(1 - x, 3),
  outExpo: (x: number) => (x === 1 ? 1 : 1 - Math.pow(2, -10 * x)),
  in: (x: number) => x * x * x,
  inOutSine: (x: number) => -(Math.cos(Math.PI * x) - 1) / 2,
  outBack: (x: number) => {
    const c1 = 1.2;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  },
};

/** 带缓动的区间插值 */
export const tween = (t: number, a: number, b: number, from: number, to: number, fn = ease.inOut) =>
  lerp(from, to, fn(prog(t, a, b)));

/** 进入-停留-退出 的不透明度包络 */
export const envelope = (t: number, start: number, end: number, fadeIn = 0.4, fadeOut = 0.4) =>
  Math.min(prog(t, start, start + fadeIn), 1 - prog(t, end - fadeOut, end));

/** 确定性伪随机（同一 seed 每帧结果一致） */
export const rand = (seed: number) => {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/** 平滑一维噪声（用于有机运动：呼吸、漂浮、手持感） */
export const noise1 = (x: number, seed = 0) => {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return lerp(rand(i + seed * 101.3), rand(i + 1 + seed * 101.3), u) * 2 - 1;
};

/** 节拍工具：与配乐 BPM 对齐 */
export const beat = (bpm: number) => 60 / bpm;
export const snapToBeat = (t: number, bpm: number, div = 2) => {
  const b = beat(bpm) / div;
  return Math.round(t / b) * b;
};
