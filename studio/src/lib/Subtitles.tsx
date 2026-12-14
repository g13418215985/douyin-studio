/**
 * 动态字幕排版系统（无配音模式核心组件）
 *
 * - 文案标记：{关键词} 高亮；\n 手动换行（每屏 ≤ 2 行）
 * - 风格（style）按内容功能选择，而不是全片同一种动画：
 *     hero   大字逐字显影（开场钩子 / 核心结论）
 *     rise   短句整体上浮（科普说明，信息清晰优先）
 *     breath 字距由松到紧“呼吸”（情绪句、结尾）
 *     ink    墨迹晕开逐字出现（历史段、纸张质感）
 *     year   巨型年份落定 + 地名
 *     data   数字关键词自动“数起来”（数据段）
 *     alert  关键词变红 + 下划线划出（转折、风险）
 *     note   小字号带竖线（第三方观点、需要区分口径的信息）
 * - 位置默认在安全区下部（见 theme.SUB_ZONE），可被单条字幕或场景覆盖。
 * - 阅读时长由 cues.json 决定；组件在退场前 0.25s 淡出，避免硬切。
 */
import React from "react";
import { AbsoluteFill } from "remotion";
import { useSec, prog, ease, clamp, lerp } from "./core";
import { FONT, Palette, SUB_ZONE } from "./theme";

export type SubCue = {
  t: number;
  d: number;
  text: string;
  style: string;
  tag?: string;
  source?: string;
  year?: string;
  label?: string;
  y?: number;
};

type Token = { ch: string; key: boolean; line: number };

const tokenize = (text: string): Token[] => {
  const out: Token[] = [];
  let key = false;
  let line = 0;
  for (const ch of text) {
    if (ch === "{") { key = true; continue; }
    if (ch === "}") { key = false; continue; }
    if (ch === "\n") { line++; continue; }
    out.push({ ch, key, line });
  }
  return out;
};

/** 关键词若为数字，返回按进度“数起来”的字符串 */
const countUp = (word: string, p: number) => {
  const m = word.match(/^([+-]?)([\d,]+(?:\.\d+)?)(.*)$/);
  if (!m) return word;
  const [, sign, num, rest] = m;
  const target = parseFloat(num.replace(/,/g, ""));
  const decimals = (num.split(".")[1] || "").length;
  const v = target * ease.outExpo(p);
  return sign + v.toFixed(decimals) + rest;
};

const groupKeywords = (tokens: Token[]) => {
  // 把连续关键词字符合并成词，便于数字滚动
  const groups: { text: string; key: boolean; line: number }[] = [];
  for (const tk of tokens) {
    const last = groups[groups.length - 1];
    if (last && last.key === tk.key && last.line === tk.line) last.text += tk.ch;
    else groups.push({ text: tk.ch, key: tk.key, line: tk.line });
  }
  return groups;
};

const STYLE_SIZE: Record<string, number> = {
  hero: 84, rise: 60, breath: 62, ink: 60, year: 64, data: 60, alert: 62, note: 46,
};

export const Subtitle: React.FC<{ cue: SubCue; pal: Palette; t: number }> = ({ cue, pal, t }) => {
  const local = t - cue.t;
  const out = 1 - prog(local, cue.d - 0.28, cue.d);
  const style = cue.style;
  const size = STYLE_SIZE[style] ?? 58;
  const serif = ["hero", "breath", "ink", "year"].includes(style);
  const tokens = tokenize(cue.text);
  const lines = Math.max(...tokens.map((x) => x.line)) + 1;
  const baseY = cue.y ?? SUB_ZONE.baseY;
  const lineH = size * 1.42;

  const shadow = pal.shadow === "transparent" ? "none" : `0 2px 18px ${pal.shadow}, 0 0 4px ${pal.shadow}`;

  let blockStyle: React.CSSProperties = {};
  if (style === "rise" || style === "data" || style === "note") {
    const p = ease.out(prog(local, 0, 0.45));
    blockStyle = { transform: `translateY(${lerp(22, 0, p)}px)`, opacity: p * out };
  } else if (style === "breath") {
    const p = ease.inOutSine(prog(local, 0, 1.1));
    blockStyle = { opacity: p * out, letterSpacing: `${lerp(0.32, 0.06, p)}em` };
  } else if (style === "alert") {
    const p = ease.out(prog(local, 0, 0.35));
    blockStyle = { opacity: p * out, transform: `scale(${lerp(1.04, 1, p)})` };
  } else {
    blockStyle = { opacity: out };
  }

  // 逐字类风格的每字进度
  const perChar = style === "hero" ? 0.045 : style === "ink" ? 0.05 : 0;
  const groups = groupKeywords(tokens);
  let charIndex = 0;

  const renderLine = (li: number) =>
    groups
      .filter((g) => g.line === li)
      .map((g, gi) => {
        const startIdx = charIndex;
        charIndex += [...g.text].length;
        if (perChar > 0) {
          return [...g.text].map((ch, ci) => {
            const p = clamp((local - (startIdx + ci) * perChar) / (style === "ink" ? 0.5 : 0.35));
            const e = ease.out(p);
            const blur = style === "ink" ? lerp(8, 0, e) : lerp(10, 0, e);
            return (
              <span
                key={`${gi}-${ci}`}
                style={{
                  display: "inline-block",
                  opacity: e,
                  filter: `blur(${blur}px)`,
                  transform: style === "hero" ? `translateY(${lerp(18, 0, e)}px)` : undefined,
                  color: g.key ? pal.accent : pal.text,
                  fontSize: g.key && style === "hero" ? size * 1.28 : undefined,
                  fontWeight: g.key ? 900 : undefined,
                  whiteSpace: "pre",
                }}
              >
                {ch}
              </span>
            );
          });
        }
        const isNum = /^[+-]?[\d,.]+/.test(g.text);
        const shown = g.key && (style === "data" || style === "alert") && isNum ? countUp(g.text, prog(local, 0.1, 1.3)) : g.text;
        const underline = style === "alert" && g.key;
        return (
          <span
            key={gi}
            style={{
              color: g.key ? pal.accent : pal.text,
              fontWeight: g.key ? 900 : undefined,
              fontSize: g.key && (style === "data" || style === "alert") ? size * 1.22 : undefined,
              position: "relative",
              fontVariantNumeric: "tabular-nums",
              whiteSpace: "pre",
            }}
          >
            {shown}
            {underline && (
              <span
                style={{
                  position: "absolute", left: 0, bottom: -6, height: 6, borderRadius: 3,
                  width: `${ease.out(prog(local, 0.4, 0.9)) * 100}%`, background: pal.accent,
                }}
              />
            )}
          </span>
        );
      });

  const year = style === "year" && cue.year;
  const yearP = ease.out(prog(local, 0, 0.5));

  return (
    <div
      style={{
        position: "absolute",
        left: SUB_ZONE.centerX - SUB_ZONE.maxWidth / 2,
        width: SUB_ZONE.maxWidth,
        top: baseY - lines * lineH,
        textAlign: "center",
        fontFamily: serif ? FONT.serif : FONT.sans,
        fontWeight: serif ? 700 : 500,
        fontSize: size,
        lineHeight: `${lineH}px`,
        color: pal.text,
        textShadow: shadow,
        ...blockStyle,
      }}
    >
      {year && (
        <div
          style={{
            position: "absolute", left: 0, right: 0, top: -320,
            fontFamily: FONT.serif, fontWeight: 900, fontSize: 230, lineHeight: "240px",
            letterSpacing: "0.02em", color: pal.accent,
            transform: `scale(${lerp(1.18, 1, yearP)})`, opacity: yearP,
          }}
        >
          {cue.year}
        </div>
      )}
      {style === "note" && cue.label !== "" && (
        <div style={{ fontSize: 30, color: pal.accent, letterSpacing: "0.2em", marginBottom: 8, fontWeight: 700 }}>
          ▍第三方观点
        </div>
      )}
      {cue.label && style !== "note" && (
        <div style={{ fontSize: 28, color: pal.sub, letterSpacing: "0.3em", marginBottom: 6 }}>{cue.label}</div>
      )}
      {Array.from({ length: lines }).map((_, li) => (
        <div key={li}>{renderLine(li)}</div>
      ))}
      {cue.tag && (
        <div
          style={{
            fontFamily: FONT.sans, fontStyle: "italic", fontWeight: 400, fontSize: 30, lineHeight: "44px",
            color: pal.sub, letterSpacing: "0.04em", marginTop: 10, opacity: ease.out(prog(local, 0.5, 1.1)),
          }}
        >
          {cue.tag}
        </div>
      )}
    </div>
  );
};

/** 来源标注：小字，放在字幕上方左侧，避开右侧按钮列 */
export const SourceTag: React.FC<{ text: string; opacity: number; color: string; y?: number }> = ({
  text, opacity, color, y = 1470,
}) => (
  <div
    style={{
      position: "absolute", left: 80, top: y, fontFamily: FONT.sans, fontSize: 26,
      color, opacity: opacity * 0.85, letterSpacing: "0.04em",
    }}
  >
    来源：{text}
  </div>
);

export const SubtitleTrack: React.FC<{
  cues: SubCue[];
  palette: (t: number) => Palette;
  yFor?: (cue: SubCue) => number | undefined;
}> = ({ cues, palette, yFor }) => {
  const t = useSec();
  const active = cues.filter((c) => t >= c.t && t < c.t + c.d);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {active.map((c) => {
        const pal = palette(c.t);
        const y = yFor?.(c) ?? c.y;
        const local = t - c.t;
        const so = Math.min(prog(local, 0.3, 0.8), 1 - prog(local, c.d - 0.3, c.d));
        return (
          <React.Fragment key={c.t}>
            <Subtitle cue={{ ...c, y }} pal={pal} t={t} />
            {c.source && <SourceTag text={c.source} opacity={so} color={pal.sub} />}
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};
