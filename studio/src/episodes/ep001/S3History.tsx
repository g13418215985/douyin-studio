// S3 历史：老面 → 1986 宜昌 → 2000 吨生产线 → 工业化 → 时间轴（钢笔线描 + 水彩）
import React from "react";
import { AbsoluteFill } from "remotion";
import { Paper, InkStroke, Seal, ridge, INK } from "../../lib/visual/Ink";
import { prog, ease, lerp, tween, rand, noise1 } from "../../lib/core";
import { FONT } from "../../lib/theme";

const P = (L: number, a: number, b: number) => ease.inOut(prog(L, a, b));

export const S3History: React.FC<{ L: number }> = ({ L }) => {
  const partA = 1 - prog(L, 6.3, 7.1);
  const cam = lerp(1.04, 1, ease.out(prog(L, 0, 6))) * lerp(1, 1.05, prog(L, 7, 17));
  // 老面：被撕下的一小块
  const tear = ease.inOut(prog(L, 2.0, 3.3));
  const pieceX = lerp(735, 830, tear);
  const pieceY = lerp(800, 560, tear) - Math.sin(tear * Math.PI) * 80;
  // 碱：勺子倾斜、粉末落下
  const spoonTilt = tween(L, 4.6, 5.3, 0, -38);
  const darken = ease.in(prog(L, 16.2, 17.14));

  return (
    <AbsoluteFill>
      <Paper darken={darken * 0.96} />
      <AbsoluteFill style={{ transform: `scale(${cam})`, transformOrigin: "540px 800px" }}>
        <svg width={1080} height={1920}>
          {/* ── A：老面 ── */}
          <g opacity={partA}>
            {/* 大面盆 */}
            <InkStroke d="M 210 900 Q 540 980 870 900" p={P(L, 0.1, 1.0)} w={5} />
            <InkStroke d="M 210 900 Q 540 830 870 900" p={P(L, 0.2, 1.1)} w={4} />
            <InkStroke d="M 210 900 Q 250 1090 540 1100 Q 830 1090 870 900" p={P(L, 0.4, 1.4)} w={5}
              fill="rgba(120,90,60,0.12)" fillP={P(L, 1.2, 2)} />
            {/* 面团穹顶 */}
            <InkStroke d="M 280 895 Q 300 700 540 690 Q 760 700 790 880" p={P(L, 0.8, 1.9)} w={4.5}
              fill="rgba(235,214,170,0.55)" fillP={P(L, 1.4, 2.4)} />
            {/* 排线阴影 */}
            {Array.from({ length: 9 }).map((_, i) => (
              <InkStroke key={i} d={`M ${640 + i * 14} ${760 + i * 6} l ${-22} ${60}`} p={P(L, 1.5 + i * 0.05, 1.9 + i * 0.05)} w={2} rough={false} opacity={0.6} />
            ))}
            {/* 撕下的老面 */}
            <g opacity={prog(L, 1.9, 2.1)}>
              <InkStroke d={`M ${pieceX - 45} ${pieceY} q 10 -45 45 -48 q 40 2 45 46 q -45 18 -90 2 z`} p={1} w={4}
                fill="rgba(214,186,130,0.8)" fillP={1} />
            </g>
            <InkStroke d="M 740 790 q 60 -120 80 -190" p={P(L, 2.0, 3.0)} w={2} rough={false} opacity={0.45} />
            {/* 小碗与湿布 */}
            <InkStroke d="M 740 600 Q 830 650 920 600 Q 900 680 830 685 Q 760 680 740 600" p={P(L, 3.2, 4.0)} w={4}
              fill="rgba(150,170,180,0.25)" fillP={P(L, 3.6, 4.2)} />
            <InkStroke d="M 760 585 Q 800 545 840 575 Q 880 540 915 590" p={P(L, 3.7, 4.4)} w={3} opacity={0.85} />
            <text x={830} y={745} textAnchor="middle" fontFamily={FONT.serif} fontSize={34} fill={INK}
              opacity={prog(L, 4.0, 4.6) * 0.8}>下回用</text>
            {/* 碱罐 + 勺子 + 落下的粉末 */}
            <InkStroke d="M 170 640 L 170 520 Q 170 500 190 500 L 290 500 Q 310 500 310 520 L 310 640 Q 240 660 170 640 Z" p={P(L, 3.9, 4.6)} w={4}
              fill="rgba(240,236,224,0.7)" fillP={P(L, 4.3, 4.8)} />
            <text x={240} y={598} textAnchor="middle" fontFamily={FONT.serif} fontWeight={900} fontSize={60} fill={INK}
              opacity={prog(L, 4.4, 4.9)}>碱</text>
            <g transform={`rotate(${spoonTilt} 360 520)`} opacity={prog(L, 4.5, 4.8)}>
              <InkStroke d="M 330 500 L 470 470" p={1} w={6} rough={false} />
              <InkStroke d="M 470 470 q 40 -10 50 10 q -10 25 -50 10 z" p={1} w={4} fill="rgba(240,236,224,0.9)" fillP={1} />
            </g>
            {Array.from({ length: 16 }).map((_, i) => {
              const st = 5.0 + rand(i) * 0.9;
              const p = prog(L, st, st + 0.7);
              if (p <= 0 || p >= 1) return null;
              return <circle key={i} cx={480 + rand(i + 9) * 40 + p * 20} cy={520 + ease.in(p) * 230} r={3 + rand(i + 3) * 2} fill={INK} opacity={0.7 * (1 - p)} />;
            })}
          </g>

          {/* ── B：宜昌山水 + 工厂 ── */}
          <g opacity={prog(L, 6.6, 7.0)}>
            <circle cx={820} cy={390} r={70} fill="#c4513b" opacity={0.85 * P(L, 7.0, 8.0)} />
            <InkStroke d={ridge(640, 200, 1.3)} p={P(L, 6.8, 8.2)} w={3} opacity={0.45} fill="rgba(110,100,90,0.18)" fillP={0} />
            <InkStroke d={ridge(760, 150, 3.7)} p={P(L, 7.0, 8.5)} w={4.5} opacity={0.85} />
            {/* 长江两岸 */}
            <InkStroke d="M -20 840 C 260 800, 620 880, 1100 830" p={P(L, 7.3, 8.6)} w={4} />
            <InkStroke d="M -20 960 C 300 930, 700 990, 1100 940" p={P(L, 7.5, 8.8)} w={4} />
            {Array.from({ length: 10 }).map((_, i) => {
              const x = 60 + i * 100 + rand(i) * 30;
              const y = 880 + rand(i + 4) * 50;
              return <InkStroke key={i} d={`M ${x + noise1(L * 0.5, i) * 6} ${y} q 25 -8 50 0`} p={P(L, 8.0 + i * 0.05, 8.6 + i * 0.05)} w={2.5} rough={false} opacity={0.5} />;
            })}
            <text x={130} y={915} fontFamily={FONT.serif} fontSize={32} fill={INK} opacity={0.7 * prog(L, 8.4, 9)} letterSpacing="0.3em">长江</text>
            {/* 工厂（1986 年生产线示意） */}
            <InkStroke d="M 420 840 L 420 700 L 470 660 L 470 700 L 520 660 L 520 700 L 570 660 L 570 700 L 620 660 L 620 840" p={P(L, 9.1, 10.3)} w={4.5}
              fill="rgba(196,150,90,0.55)" base="#e6d8bb" fillP={P(L, 12.6, 13.6)} />
            <InkStroke d="M 650 840 L 650 560 L 685 560 L 685 840" p={P(L, 9.5, 10.4)} w={4.5}
              fill="rgba(150,90,70,0.55)" base="#e6d8bb" fillP={P(L, 12.8, 13.8)} />
            <InkStroke d="M 715 840 L 715 730 Q 750 705 785 730 L 785 840 Z" p={P(L, 9.8, 10.7)} w={4}
              fill="rgba(110,140,160,0.55)" base="#e6d8bb" fillP={P(L, 13.0, 14.0)} />
            <InkStroke d="M 800 840 L 800 750 Q 830 730 860 750 L 860 840 Z" p={P(L, 10.0, 10.9)} w={4}
              fill="rgba(110,140,160,0.5)" base="#e6d8bb" fillP={P(L, 13.1, 14.1)} />
            {[450, 500, 550, 600].map((x, i) => (
              <InkStroke key={x} d={`M ${x} 740 l 0 40`} p={P(L, 10.3 + i * 0.08, 10.7 + i * 0.08)} w={10} rough={false} opacity={0.7} />
            ))}
            {/* 烟 */}
            {Array.from({ length: 3 }).map((_, i) => {
              const ph = (L * 0.25 + i / 3) % 1;
              const o = prog(L, 10.6, 11.4) * (1 - ph);
              return (
                <path key={i} d={`M ${667 + ph * 60} ${545 - ph * 230} q 30 -30 60 0 q 30 30 60 0`} fill="none" stroke={INK}
                  strokeWidth={3} opacity={o * 0.55} />
              );
            })}
            <Seal x={880} y={640} text="安琪" size={110} p={prog(L, 12.7, 13.2)} />
          </g>

          {/* ── C：时间轴 ── */}
          <g opacity={prog(L, 14.6, 14.9)}>
            <InkStroke d="M 90 1110 L 960 1110" p={P(L, 14.6, 15.6)} w={3.5} />
            <InkStroke d="M 940 1096 L 970 1110 L 940 1124" p={P(L, 15.5, 15.8)} w={3.5} rough={false} />
            {[
              { x: 150, y: "1986", s: "建线" },
              { x: 340, y: "2000", s: "上市" },
              { x: 560, y: "2013", s: "埃及工厂" },
              { x: 750, y: "2017", s: "俄罗斯公司" },
            ].map((k, i) => {
              const a = 14.8 + i * 0.22;
              const hl = k.y === "2000";
              return (
                <g key={k.y} opacity={prog(L, a, a + 0.3)}>
                  <circle cx={k.x} cy={1110} r={hl ? 13 : 9} fill={hl ? "#b3382a" : INK} />
                  <text x={k.x} y={1072} textAnchor="middle" fontFamily={FONT.serif} fontWeight={900} fontSize={hl ? 46 : 38} fill={hl ? "#b3382a" : INK}>{k.y}</text>
                  <text x={k.x} y={1162} textAnchor="middle" fontFamily={FONT.serif} fontSize={30} fill={INK} opacity={0.75}>{k.s}</text>
                </g>
              );
            })}
            <text x={930} y={1072} textAnchor="middle" fontFamily={FONT.serif} fontSize={36} fill={INK} opacity={prog(L, 15.7, 16.0)}>今天</text>
          </g>
        </svg>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
