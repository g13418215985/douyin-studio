import {loadFont} from '@remotion/fonts';
import {staticFile, continueRender, delayRender} from 'remotion';

// 字体文件由 scripts/bootstrap.sh 从 notofonts/noto-cjk（SIL OFL 1.1，可商用）下载到 public/fonts/，不依赖本地电脑字体。
export const FONT = {
  sans: '"Noto Sans SC", "WenQuanYi Zen Hei", sans-serif',
  serif: '"Noto Serif SC", "Noto Sans SC", serif',
} as const;

const faces = [
  {family: 'Noto Sans SC', file: 'NotoSansSC-Regular.otf', weight: '400'},
  {family: 'Noto Sans SC', file: 'NotoSansSC-Bold.otf', weight: '700'},
  {family: 'Noto Sans SC', file: 'NotoSansSC-Black.otf', weight: '900'},
  {family: 'Noto Serif SC', file: 'NotoSerifSC-Regular.otf', weight: '400'},
  {family: 'Noto Serif SC', file: 'NotoSerifSC-Bold.otf', weight: '700'},
  {family: 'Noto Serif SC', file: 'NotoSerifSC-Black.otf', weight: '900'},
];

let started = false;
export const ensureFonts = () => {
  if (started) return;
  started = true;
  const handle = delayRender('加载中文字体');
  Promise.all(faces.map((f) => loadFont({family: f.family, url: staticFile(`fonts/${f.file}`), weight: f.weight})))
    .then(() => continueRender(handle))
    .catch((err) => {
      console.error('字体加载失败，请先运行 npm run bootstrap', err);
      continueRender(handle);
    });
};
