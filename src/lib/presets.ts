// 全项目统一的画布与安全区预设（数值来源：STYLE_GUIDE.md §2，待真机截图校准）
export const VERTICAL = {width: 1080, height: 1920, fps: 30} as const;

// 抖音界面遮挡经验值。修改这里会影响所有组件的安全区计算，修改前在 LESSONS_LEARNED 记录依据。
export const SAFE_AREA = {
  left: 60,
  right: 900, // 右侧按钮列从约 900px 开始
  top: 180,
  bottom: 1480, // 底部标题/文案/进度条区域从约 1500px 开始
} as const;

export const UI_OCCLUSION = [
  {name: '顶部状态栏/导航', x: 0, y: 0, w: 1080, h: 160},
  {name: '右侧互动按钮列', x: 900, y: 900, w: 180, h: 700},
  {name: '底部标题/文案/音乐条', x: 0, y: 1500, w: 1080, h: 420},
] as const;

export const secondsToFrames = (s: number, fps: number = VERTICAL.fps) => Math.round(s * fps);
