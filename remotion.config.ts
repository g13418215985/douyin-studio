import {Config} from '@remotion/cli/config';
import fs from 'node:fs';

// 云端优先：优先使用环境变量 CHROME_PATH，其次系统 Chrome；都没有时由 Remotion 自带 headless shell（bootstrap 会预装）。
const candidates = [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
const chrome = candidates.find((p) => p && fs.existsSync(p));
if (chrome) Config.setBrowserExecutable(chrome);

Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(92);
Config.setCodec('h264');
Config.setPixelFormat('yuv420p');
Config.setConcurrency(Number(process.env.RENDER_CONCURRENCY ?? 3));
Config.setOverwriteOutput(true);
