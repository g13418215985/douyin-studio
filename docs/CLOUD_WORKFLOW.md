# 云端架构与存储

## 三层存储
| 层 | 位置 | 存什么 | 跨会话/跨设备 |
|---|---|---|---|
| 源代码与记忆 | GitHub 私有仓库 `g13418215985/douyin-studio` | 代码、规范、记忆、组件、素材索引、授权记录、经验 | 是 |
| 大文件与成片 | Claude 项目文件夹 `/mnt/project-files/douyin-studio/` | 成片 MP4、手机预览版、封面、QA 联系表、素材原件、字体缓存、仓库 bundle 备份 | 是（项目内所有线程可见；手机 Claude App 可预览/下载） |
| 临时工作区 | 会话容器本地 `~/douyin-studio` | node_modules、渲染中间文件 | 否（容器重建即丢失，约 30 天清理） |

> 为什么不直接在项目文件夹里开发：它是网络挂载盘，不支持符号链接，Git 与 node_modules 在上面不可靠；所以代码在容器本地开发，完成后用 `scripts/persist.sh` 提交到 GitHub 并同步到项目文件夹。

## 每次云端任务的标准流程
1. **恢复仓库**：项目线程使用云端环境 `douyin-studio` 时，仓库自动克隆并由启动脚本运行 bootstrap；否则 `git clone /mnt/project-files/douyin-studio/_repo/douyin-studio.bundle ~/douyin-studio`。
2. **安装依赖**：`bash scripts/bootstrap.sh`（字体优先从项目文件夹缓存复制）。
3. **读记录**：README 列出的规范与历史。
4. **制作**：每期代码在 `src/episodes/<期>/`，文字资料在 `episodes/<期>/`。
5. **渲染与自动 QA**：`bash scripts/render.sh <Composition> <期>` → 自动生成 `final.mp4`、`preview_720p.mp4`、`cover.png`（若有）、`qa_contact_sheet.jpg`、`qa_auto.md`，并复制到项目文件夹 `episodes/<期>/output/`。
6. **人工审核**：按 QA_CHECKLIST 看实际成片与联系表，写 `QA_REPORT.md`。
7. **交付**：在线程中附上成片、预览版、封面、发布文案（手机上直接查看/下载）。
8. **持久化**：`git commit` → `bash scripts/persist.sh`（推 GitHub + bundle 备份 + 镜像文本文件，不覆盖其他线程的修改）。

## 素材来源（云端可直接访问，已放行网络）
| 来源 | 状态 | 说明 |
|---|---|---|
| Mixkit（音乐/音效/视频） | 网站可访问 | 无官方 API；逐个确认 Mixkit License 条款后下载并登记 |
| Freesound（音效） | API 可达，需 `FREESOUND_API_KEY` | 只用 CC0 / CC-BY（署名）；不用 CC-BY-NC 做可能商用的作品 |
| Pixabay（图片/视频/音乐） | API 可达，需 `PIXABAY_API_KEY` | 网站本身拒绝脚本访问（站方 403），只走官方 API，不绕过 |
| Pexels（图片/视频） | API 可达，需 `PEXELS_API_KEY` | 同上 |
| 巨潮资讯、上交所、深交所、港交所披露易、SEC | 可访问 | 公告与财报原文 |
| ChatGPT 图像 | 云端无法直接调用 | 我出提示词 → 用户手机生成 → 上传到线程 → `scripts/ingest_uploads.sh` 归档并登记"AI 示意" |

API Key 属于密钥，不能写进代码或启动脚本；由用户在云端环境设置里以环境变量（密钥）形式添加。
