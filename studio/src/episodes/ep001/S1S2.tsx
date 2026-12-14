// S1 钩子：会呼吸的面团 → 推入；S2 微观：酵母吃糖、吐气、撑开面筋、出芽
import React from "react";
import { AbsoluteFill } from "remotion";
import { Kitchen } from "../../lib/visual/Kitchen";
import { MicroDefs, YeastCell, Bubble, Strands, DepthCells, Sugar } from "../../lib/visual/Micro";
import { ease, lerp, prog, tween, rand, noise1, clamp } from "../../lib/core";

/** S1：0 ~ 8.57s。面团在 8 秒内明显“发”起来；7.0s 起镜头快速推入面团表面 */
export const S1Hook: React.FC<{ t: number }> = ({ t }) => {
  const rise = tween(t, 0, 8.5, 0.12, 0.85, ease.inOutSine);
  const push = tween(t, 0, 7, 1, 1.12, ease.inOutSine);
  const dive = ease.in(prog(t, 6.9, 8.6));
  const scale = 1.32 * push * lerp(1, 6, dive);
  // 构图：碗与面团放大到画面中上部，下方深色桌面留给字幕；推入目标为面团顶部表面
  const oy = lerp(-170, 120, dive);
  return (
    <AbsoluteFill style={{ background: "#21160f" }}>
      <AbsoluteFill
        style={{
          transform: `translateY(${oy}px) scale(${scale})`,
          transformOrigin: "540px 1000px",
          filter: dive > 0.05 ? `blur(${dive * 14}px)` : undefined,
        }}
      >
        <Kitchen t={t} rise={rise} warmth={1} dimples={14} />
      </AbsoluteFill>
      {/* 字幕区压暗：保证手机端可读 */}
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0) 60%, rgba(12,7,3,0.72) 74%, rgba(12,7,3,0.85) 100%)", opacity: 1 - prog(t, 7.4, 8.2) }} />
      {/* 推入面团时画面被奶油色填满，作为进入微观世界的“门” */}
      <AbsoluteFill style={{ background: "#efdcb8", opacity: ease.in(prog(t, 7.6, 8.57)) }} />
    </AbsoluteFill>
  );
};

/** S2：局部时间 L = t - 8.5714，时长 17.14s */
export const S2Micro: React.FC<{ L: number }> = ({ L }) => {
  // 进入：奶油色 → 显微暗场
  const enter = ease.out(prog(L, 0, 1.3));
  // 镜头：主细胞特写 → 拉远看面筋网络（8.5–11.5）→ 回到细胞出芽（11.7–14.5）→ 繁殖铺满（14.5–）
  const zoomOut = ease.inOut(prog(L, 8.2, 9.6)) * (1 - ease.inOut(prog(L, 11.2, 12.2)));
  const camS = lerp(1, 0.55, zoomOut) * lerp(1.06, 1, ease.out(prog(L, 0, 3))) * lerp(1, 0.7, ease.inOut(prog(L, 14.6, 17)));
  const cx = 540;
  const cy = 760;

  // 糖：3.6s 起从左侧流入，被细胞吸收
  const sugars = Array.from({ length: 16 }).map((_, i) => {
    const st = 3.5 + i * 0.13;
    const p = prog(L, st, st + 1.6);
    if (p <= 0 || p >= 1) return null;
    const sx = -80 + rand(i) * 60;
    const sy = 380 + rand(i + 30) * 760;
    const tx = cx + (rand(i + 5) - 0.5) * 60;
    const ty = cy + (rand(i + 8) - 0.5) * 60;
    const e = ease.inOut(p);
    return { x: lerp(sx, tx, e) + Math.sin(p * 6 + i) * 20, y: lerp(sy, ty, e), o: (1 - prog(p, 0.82, 1)) * prog(p, 0, 0.1), rot: L * 40 + i * 20 };
  });

  // CO₂：6.0s 起从细胞右上方放出小气泡，汇入大气泡
  const big = { x: 820, y: 520, r: tween(L, 6.4, 11, 0, 190, ease.out) };
  const small = Array.from({ length: 12 }).map((_, i) => {
    const st = 6.0 + i * 0.2;
    const p = prog(L, st, st + 1.1);
    if (p <= 0 || p >= 1) return null;
    const e = ease.inOut(p);
    return {
      x: lerp(cx + 60, big.x, e) + Math.sin(p * 5 + i) * 25,
      y: lerp(cy - 50, big.y, e),
      r: lerp(6, 18, p) * (1 - prog(p, 0.85, 1)),
    };
  });
  // 拉远段的多个气泡（面筋被撑开）
  const field = [
    { x: 820, y: 520, r: big.r },
    { x: 250, y: 300, r: tween(L, 8.4, 11.4, 0, 150, ease.out) },
    { x: 300, y: 1250, r: tween(L, 8.8, 11.6, 0, 210, ease.out) },
    { x: 880, y: 1380, r: tween(L, 9.1, 11.8, 0, 130, ease.out) },
    { x: 560, y: -150, r: tween(L, 9.3, 11.8, 0, 170, ease.out) },
  ];
  const strandsOpacity = 0.35 + 0.65 * zoomOut;

  // 出芽：11.8–14.3
  const bud = clamp(prog(L, 11.9, 14.4));
  // 繁殖：14.4s 起 1→多
  const colony = Array.from({ length: 18 }).map((_, i) => {
    const st = 14.4 + rand(i + 3) * 1.8;
    const p = ease.outBack(prog(L, st, st + 0.6));
    const a = rand(i + 11) * Math.PI * 2;
    const d = 230 + rand(i + 13) * 720;
    let y = cy + Math.sin(a) * d * 1.2;
    // 字幕区（y 1150–1520）不放细胞，保证可读
    if (y > 1100 && y < 1560) y = y < 1330 ? 1100 - rand(i + 17) * 120 : 1600 + rand(i + 19) * 200;
    return { x: cx + Math.cos(a) * d, y, p, seed: i + 20 };
  });

  return (
    <AbsoluteFill>
      <svg width={1080} height={1920}>
        <MicroDefs />
        <rect width={1080} height={1920} fill="url(#m-bg)" />
        <g transform={`translate(${cx} ${cy}) scale(${camS}) translate(${-cx} ${-cy})`}>
          <DepthCells t={L} layer="back" />
          <Strands t={L} bubbles={field} opacity={strandsOpacity} />
          {field.slice(1).map((b, i) => (
            <Bubble key={i} x={b.x} y={b.y} r={b.r} opacity={zoomOut} />
          ))}
          <Bubble x={big.x} y={big.y} r={big.r} />
          {small.map((s, i) => s && <Bubble key={i} x={s.x} y={s.y} r={s.r} />)}
          {sugars.map((s, i) => s && <Sugar key={i} x={s.x} y={s.y} s={9} rot={s.rot} opacity={s.o} />)}
          {colony.map((c, i) =>
            c.p > 0 ? <YeastCell key={i} x={c.x} y={c.y} r={120 * c.p} t={L} seed={c.seed} opacity={Math.min(1, c.p)} /> : null,
          )}
          <YeastCell x={cx + noise1(L * 0.3, 2) * 8} y={cy + noise1(L * 0.25, 5) * 8} r={175} t={L} seed={1}
            bud={bud} budAngle={-0.5} />
        </g>
        <DepthCells t={L} layer="front" opacity={0.7} />
        <rect width={1080} height={1920} fill="#efdcb8" opacity={1 - enter} />
      </svg>
    </AbsoluteFill>
  );
};

export const _unused = { noise1 };
