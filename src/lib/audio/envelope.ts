// 与 audiokit.py 相同的淡入淡出/避让数学，保证 Remotion 预览与 FFmpeg 混音听感一致。
import type {EnvelopeEvent, LayerType, SoundLayer} from './types';

export const dbToGain = (d: number) => Math.pow(10, d / 20);
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const equalPower = (t: number) => Math.sin((clamp01(t) * Math.PI) / 2);

/** 单层在其局部时间 t（秒，从层开始算）的淡入淡出增益。 */
export const layerFade = (layer: SoundLayer, t: number, length: number): number => {
  const isSfx = layer.type === 'sfx';
  const fi = layer.fade_in ?? (isSfx ? 0 : 1.0);
  const fo = layer.fade_out ?? (isSfx ? 0.02 : 1.5);
  let g = 1;
  if (fi > 0) g *= equalPower(t / fi);
  if (fo > 0) g *= equalPower((length - t) / fo);
  return g;
};

/** 全局时间 T（秒）时，某总线的避让/静默增益（多事件取最低）。 */
export const busEnvelope = (bus: LayerType, T: number, duck: EnvelopeEvent[] = [], silence: EnvelopeEvent[] = []): number => {
  let g = 1;
  const apply = (e: EnvelopeEvent, defDepth: number) => {
    if (!(e.targets ?? ['bgm']).includes(bus)) return;
    const depth = dbToGain(e.depth_db ?? defDepth);
    const r = Math.max(e.ramp ?? 0.3, 1e-3);
    let v = 1;
    if (T >= e.start - r && T < e.start) v = 1 - (1 - depth) * ((T - (e.start - r)) / r);
    else if (T >= e.start && T < e.end) v = depth;
    else if (T >= e.end && T < e.end + r) v = depth + (1 - depth) * ((T - e.end) / r);
    g = Math.min(g, v);
  };
  duck.forEach((e) => apply(e, -60));
  silence.forEach((e) => apply(e, -80));
  return g;
};
