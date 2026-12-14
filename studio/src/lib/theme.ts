// 全局视觉常量：字体、手机端安全区（抖音 1080×1920）
export const FONT = {
  serif: '"Noto Serif CJK SC", "Source Han Serif SC", serif',
  sans: '"Noto Sans CJK SC", "Source Han Sans SC", sans-serif',
};

/**
 * 抖音竖屏 UI 遮挡区域（经验值，1080×1920）：
 * - 顶部 0~170：状态栏 + 顶部 tab
 * - 右侧 x>930，y 800~1560：头像/点赞/评论/收藏/分享按钮列
 * - 底部 y>1540：作者名、文案、音乐条、底部导航
 * 重要文字只放在 SAFE 矩形内。
 */
export const SAFE = { top: 180, bottom: 1520, left: 72, right: 920 };
export const SUB_ZONE = { centerX: 500, baseY: 1380, maxWidth: 820 };

export type Palette = {
  text: string;
  accent: string;
  shadow: string;
  sub: string;
};

export const PALETTES: Record<string, Palette> = {
  warm: { text: "#fbf3e4", accent: "#f2b544", shadow: "rgba(20,10,0,0.75)", sub: "#d9c6a5" },
  micro: { text: "#eefaf6", accent: "#7ef0c8", shadow: "rgba(0,12,16,0.8)", sub: "#9cc9bd" },
  ink: { text: "#2e2014", accent: "#a8371f", shadow: "transparent", sub: "#6d5a44" },
  night: { text: "#f4f6fb", accent: "#f2b544", shadow: "rgba(0,0,8,0.8)", sub: "#9fb0c8" },
  editorial: { text: "#f5f1ea", accent: "#f2b544", shadow: "rgba(0,0,0,0.7)", sub: "#a7a199" },
};
