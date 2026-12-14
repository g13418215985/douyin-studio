// 音乐节奏与镜头联动：读取 audiokit.py analyze 输出的节拍网格，把镜头切换/信息出现吸附到节拍。
// 不强制卡点：snap 只在 tolerance 内吸附，超出则保留原时间（允许长镜头与自然停顿）。
import {useCurrentFrame, useVideoConfig} from 'remotion';
import type {BeatGrid} from './types';

/** 把时间 t（秒）吸附到最近的节拍（或强拍），offset 为曲目在成片中的起点、srcIn 为曲目裁切起点。 */
export const snapToBeat = (t: number, grid: BeatGrid, opts: {offset?: number; srcIn?: number; tolerance?: number; downbeatsOnly?: boolean} = {}): number => {
  const {offset = 0, srcIn = 0, tolerance = 0.25, downbeatsOnly = false} = opts;
  const beats = (downbeatsOnly ? grid.downbeats : grid.beats).map((b) => b - srcIn + offset);
  let best = t;
  let bestD = Infinity;
  for (const b of beats) {
    const d = Math.abs(b - t);
    if (d < bestD) { bestD = d; best = b; }
  }
  return bestD <= tolerance ? best : t;
};

/** 把一组镜头时长（秒）转换为吸附到节拍后的切点（帧），保证每个镜头不短于 minShot 秒。 */
export const beatCuts = (shotDurations: number[], grid: BeatGrid, fps: number, opts: {offset?: number; srcIn?: number; tolerance?: number; minShot?: number; downbeatsOnly?: boolean} = {}): number[] => {
  const {minShot = 1.0} = opts;
  const cuts: number[] = [];
  let t = 0;
  let prev = 0;
  for (const d of shotDurations) {
    t += d;
    let c = snapToBeat(t, grid, opts);
    if (c - prev < minShot) c = t;
    cuts.push(Math.round(c * fps));
    prev = c;
    t = c; // 后续镜头以吸附后的切点为基准，避免误差累积
  }
  return cuts;
};

/** 当前帧距最近一拍的“脉冲”值 0..1（拍点为 1，按 decay 秒衰减），用于克制的呼吸感动画（如光晕、刻度）。 */
export const useBeatPulse = (grid: BeatGrid, opts: {offset?: number; srcIn?: number; decay?: number; downbeatsOnly?: boolean} = {}): number => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {offset = 0, srcIn = 0, decay = 0.35, downbeatsOnly = true} = opts;
  const t = frame / fps;
  const beats = downbeatsOnly ? grid.downbeats : grid.beats;
  let last = -Infinity;
  for (const b of beats) {
    const bt = b - srcIn + offset;
    if (bt <= t) last = bt; else break;
  }
  return last === -Infinity ? 0 : Math.exp(-(t - last) / decay);
};
