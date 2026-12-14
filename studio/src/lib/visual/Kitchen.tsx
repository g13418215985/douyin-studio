/**
 * Kitchen —— 写实风格的厨房台面镜头：窗光、木桌、瓷碗、会“呼吸”的面团。
 * 可复用于任何“日常生活切入”的开场（食品、家居、消费品）。
 *
 * props
 *  t      局部时间（秒），驱动呼吸、光斑、浮尘
 *  rise   面团发酵程度 0..1（体积 1.0 → 1.55）
 *  warmth 光线色温 0 冷晨 / 1 暖阳
 *  dimples 面团表面气孔数量
 */
import React from "react";
import { AbsoluteFill } from "remotion";
import { lerp, noise1, rand } from "../core";

const W = 1080;
const H = 1920;

const doughPath = (cx: number, baseY: number, w: number, h: number, t: number, wobble = 1) => {
  // 上半部为超椭圆穹顶，加入低频噪声让轮廓像真的面团
  const pts: string[] = [];
  const N = 64;
  for (let i = 0; i <= N; i++) {
    const a = Math.PI - (i / N) * Math.PI; // 从左到右
    const c = Math.cos(a);
    const s = Math.sin(a);
    const sx = Math.sign(c) * Math.pow(Math.abs(c), 0.8);
    const sy = Math.pow(s, 0.72);
    const r = 1 + 0.018 * wobble * noise1(i * 0.35 + t * 0.4, 3) + 0.01 * Math.sin(i * 0.9);
    pts.push(`${(cx + sx * w * r).toFixed(1)},${(baseY - sy * h * r).toFixed(1)}`);
  }
  return `M${pts.join(" L")} Q ${cx} ${baseY + 30} ${pts[0]} Z`;
};

export const Kitchen: React.FC<{
  t: number;
  rise: number;
  warmth?: number;
  dimples?: number;
  steamer?: number; // 0 不显示，>0 显示蒸笼揭盖进度
  dust?: boolean;
  bowl?: boolean;
}> = ({ t, rise, warmth = 1, dimples = 10, steamer = 0, dust = true, bowl = true }) => {
  const breath = Math.sin(t * 2 * Math.PI * 0.32) * 0.012;
  const cx = 540;
  const bowlY = 1130; // 碗口高度
  const dw = lerp(250, 300, rise) * (1 + breath * 0.5);
  const dh = lerp(120, 300, rise) * (1 + breath);
  const wall = `rgb(${lerp(36, 52, warmth)},${lerp(28, 34, warmth)},${lerp(26, 22, warmth)})`;
  const lightCol = warmth > 0.5 ? "255,214,150" : "220,228,255";
  return (
    <AbsoluteFill>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        <defs>
          <radialGradient id="k-window" cx="0.18" cy="0.22" r="0.9">
            <stop offset="0" stopColor={`rgba(${lightCol},0.55)`} />
            <stop offset="0.35" stopColor={`rgba(${lightCol},0.16)`} />
            <stop offset="1" stopColor="rgba(0,0,0,0)" />
          </radialGradient>
          <linearGradient id="k-beam" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={`rgba(${lightCol},0.22)`} />
            <stop offset="1" stopColor={`rgba(${lightCol},0)`} />
          </linearGradient>
          <filter id="k-wood" x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.004 0.09" numOctaves="3" seed="4" />
            <feColorMatrix
              values="0 0 0 0 0.36  0 0 0 0 0.22  0 0 0 0 0.12  0 0 0 0.9 0"
            />
            <feComposite in2="SourceGraphic" operator="in" />
          </filter>
          <linearGradient id="k-table" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#5b3a22" />
            <stop offset="1" stopColor="#1f130b" />
          </linearGradient>
          <linearGradient id="k-bowl" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#7d7a70" />
            <stop offset="0.22" stopColor="#d9d6cb" />
            <stop offset="0.5" stopColor="#fbf8ef" />
            <stop offset="0.75" stopColor="#e6e1d3" />
            <stop offset="1" stopColor="#5d5a52" />
          </linearGradient>
          <radialGradient id="k-dough" cx="0.32" cy="0.25" r="0.85">
            <stop offset="0" stopColor="#fff6e6" />
            <stop offset="0.45" stopColor="#f1ddb9" />
            <stop offset="0.85" stopColor="#c9a777" />
            <stop offset="1" stopColor="#8f6f47" />
          </radialGradient>
          <filter id="k-bump" x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" seed="9" result="n" />
            <feDiffuseLighting in="n" surfaceScale="1.6" lightingColor="#fff4dc" result="l">
              <feDistantLight azimuth="225" elevation="52" />
            </feDiffuseLighting>
            <feComposite in="l" in2="SourceGraphic" operator="in" result="lc" />
            <feBlend in="SourceGraphic" in2="lc" mode="multiply" />
          </filter>
          <filter id="k-soft"><feGaussianBlur stdDeviation="18" /></filter>
          <filter id="k-steam"><feGaussianBlur stdDeviation="22" /></filter>
          <clipPath id="k-doughclip">
            <path d={doughPath(cx, bowlY + 20, dw, dh, t)} />
          </clipPath>
        </defs>

        {/* 墙面 + 窗光 */}
        <rect width={W} height={H} fill={wall} />
        <rect width={W} height={H} fill="url(#k-window)" />
        {/* 斜射光束：窗光的方向感 */}
        <g opacity={0.55 + 0.1 * Math.sin(t * 0.4)}>
          <polygon points="-200,80 260,40 1100,1300 700,1500" fill="url(#k-beam)" />
          <polygon points="-300,420 40,380 900,1500 560,1600" fill="url(#k-beam)" opacity={0.6} />
        </g>

        {/* 桌面 */}
        <rect x={0} y={1180} width={W} height={H - 1180} fill="url(#k-table)" />
        <rect x={0} y={1180} width={W} height={H - 1180} filter="url(#k-wood)" opacity={0.55} />
        <rect x={0} y={1176} width={W} height={6} fill="rgba(255,220,170,0.18)" />
        {/* 碗的投影 */}
        <ellipse cx={cx + 40} cy={1330} rx={360} ry={46} fill="rgba(0,0,0,0.55)" filter="url(#k-soft)" />

        {/* 碗身（后半）+ 面团 + 碗前沿 */}
        {bowl && (<>
        <ellipse cx={cx} cy={bowlY} rx={330} ry={58} fill="#3b3a35" />
        <g>
          <path d={doughPath(cx, bowlY + 20, dw, dh, t)} fill="url(#k-dough)" filter="url(#k-bump)" />
          {/* 表面气孔：发酵中的小凹坑，随时间出现 */}
          <g clipPath="url(#k-doughclip)">
            {Array.from({ length: dimples }).map((_, i) => {
              const appear = rand(i + 1) * 6;
              const life = (t - appear) / 1.6;
              if (life < 0) return null;
              const a = Math.PI * (0.15 + 0.7 * rand(i + 20));
              const rr = 0.25 + 0.6 * rand(i + 40);
              const x = cx + Math.cos(a) * dw * rr * (rand(i + 7) > 0.5 ? 1 : -1);
              const y = bowlY + 20 - Math.sin(a) * dh * (0.35 + 0.55 * rand(i + 60));
              const s = (3 + 7 * rand(i + 80)) * Math.min(1, life);
              return (
                <g key={i} opacity={0.75}>
                  <ellipse cx={x} cy={y} rx={s} ry={s * 0.7} fill="rgba(120,85,45,0.55)" />
                  <ellipse cx={x - s * 0.25} cy={y - s * 0.25} rx={s * 0.45} ry={s * 0.3} fill="rgba(255,246,225,0.6)" />
                </g>
              );
            })}
            {/* 顶部高光 */}
            <ellipse cx={cx - dw * 0.3} cy={bowlY + 20 - dh * 0.8} rx={dw * 0.35} ry={dh * 0.12} fill="rgba(255,255,245,0.25)" filter="url(#k-soft)" />
          </g>
        </g>
        <path
          d={`M ${cx - 330} ${bowlY} A 330 58 0 0 0 ${cx + 330} ${bowlY} L ${cx + 270} ${bowlY + 170} Q ${cx} ${bowlY + 230} ${cx - 270} ${bowlY + 170} Z`}
          fill="url(#k-bowl)"
        />
        <path d={`M ${cx - 330} ${bowlY} A 330 58 0 0 0 ${cx + 330} ${bowlY}`} fill="none" stroke="rgba(255,255,250,0.85)" strokeWidth={5} />
        <path d={`M ${cx - 318} ${bowlY + 34} Q ${cx} ${bowlY + 104} ${cx + 318} ${bowlY + 34}`} fill="none" stroke="rgba(38,70,130,0.75)" strokeWidth={7} />
        <path d={`M ${cx - 300} ${bowlY + 60} Q ${cx} ${bowlY + 128} ${cx + 300} ${bowlY + 60}`} fill="none" stroke="rgba(38,70,130,0.45)" strokeWidth={3} />
        <path d={`M ${cx - 255} ${bowlY + 150} Q ${cx} ${bowlY + 205} ${cx + 255} ${bowlY + 150}`} fill="none" stroke="rgba(38,70,130,0.55)" strokeWidth={4} />
        <ellipse cx={cx - 180} cy={bowlY + 70} rx={30} ry={60} fill="rgba(255,255,255,0.35)" filter="url(#k-soft)" />
        </>)}

        {/* 蒸笼（结尾）——揭盖与蒸汽 */}
        {steamer > 0 && <Steamer t={t} p={steamer} />}

        {/* 光束中的面粉浮尘：极少量，只存在于光里 */}
        {dust &&
          Array.from({ length: 22 }).map((_, i) => {
            const x0 = 80 + rand(i + 300) * 700;
            const y0 = 200 + rand(i + 400) * 900;
            const x = x0 + noise1(t * 0.15 + i, i) * 60 + t * 6;
            const y = y0 + noise1(t * 0.12 + i * 3, i + 9) * 50 - t * 4;
            const inBeam = Math.max(0, 1 - Math.abs((y - 0.95 * x) - 150) / 420);
            return <circle key={i} cx={x} cy={y} r={1.2 + rand(i) * 2.2} fill={`rgba(${lightCol},${0.55 * inBeam})`} />;
          })}
      </svg>
    </AbsoluteFill>
  );
};

/** 竹蒸笼：p 0..1 揭盖进度；揭开后白色馒头 + 蒸汽 */
const Steamer: React.FC<{ t: number; p: number }> = ({ t, p }) => {
  const cx = 540;
  const y = 1130;
  const lid = Math.min(1, p * 1.4);
  const steam = Math.max(0, p - 0.15);
  return (
    <g>
      <defs>
        <linearGradient id="st-bamboo" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#6e4f27" />
          <stop offset="0.4" stopColor="#d2a865" />
          <stop offset="0.6" stopColor="#e0b978" />
          <stop offset="1" stopColor="#6a4b25" />
        </linearGradient>
        <radialGradient id="st-bun" cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.6" stopColor="#f6f0e4" />
          <stop offset="1" stopColor="#cbbfa8" />
        </radialGradient>
      </defs>
      <rect x={cx - 360} y={y - 10} width={720} height={200} fill="url(#st-bamboo)" rx={16} />
      {Array.from({ length: 9 }).map((_, i) => (
        <rect key={i} x={cx - 360} y={y + 20 + i * 20} width={720} height={3} fill="rgba(70,45,15,0.35)" />
      ))}
      <ellipse cx={cx} cy={y - 10} rx={360} ry={60} fill="#4a3416" />
      {[-200, 0, 200].map((dx, i) => (
        <g key={i}>
          <ellipse cx={cx + dx} cy={y - 18} rx={95} ry={26} fill="rgba(0,0,0,0.3)" />
          <path d={`M ${cx + dx - 95} ${y - 18} Q ${cx + dx - 92} ${y - 140} ${cx + dx} ${y - 142} Q ${cx + dx + 92} ${y - 140} ${cx + dx + 95} ${y - 18} Z`} fill="url(#st-bun)" />
        </g>
      ))}
      {/* 盖子抬起并移出画面 */}
      <g transform={`translate(${lid * 420}, ${-lid * 520}) rotate(${lid * 18}, ${cx}, ${y - 60})`} opacity={1 - Math.max(0, lid - 0.8) * 5}>
        <path d={`M ${cx - 370} ${y - 10} Q ${cx} ${y - 210} ${cx + 370} ${y - 10} Z`} fill="url(#st-bamboo)" />
        <ellipse cx={cx} cy={y - 10} rx={370} ry={30} fill="#7a5a2c" />
      </g>
      {/* 蒸汽：大块柔和白雾上升 */}
      <g filter="url(#k-steam)" opacity={steam}>
        {Array.from({ length: 7 }).map((_, i) => {
          const ph = (t * 0.22 + i / 7) % 1;
          const x = cx - 250 + i * 80 + noise1(t * 0.5 + i, i) * 60;
          const yy = y - 160 - ph * 700;
          return <ellipse key={i} cx={x} cy={yy} rx={90 + ph * 80} ry={70 + ph * 60} fill={`rgba(255,255,255,${0.45 * (1 - ph)})`} />;
        })}
      </g>
    </g>
  );
};
