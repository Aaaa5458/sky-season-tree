# 光遇 · 季节星河树

> **一路有光 · 所遇皆星河** ｜ SKY · SEASON STAR TREE

基于 **React 18 + Three.js（React Three Fiber / Drei / Postprocessing）+ TypeScript + Vite 5** 打造的 3D 交互式「季节星河树」主题站点（支持 PC 与手机端自适应 / PWA 添加到主屏幕）。

站点以用户提供的「光遇的季节项链」为主视觉：红底金色丝带树上的 **31 枚季节项链图标**被裁切为发光圆章挂在 3D 星树上，顶部的 **光之翼徽记**成为树顶；整棵树由数万红金粒子构成，配合破屏祝福、许愿星、自定义祝福、星铃音乐盒、回忆挂卡、贺卡导出与星愿礼盒。

- **在线体验（GitHub Pages）**：<https://aaaa5458.github.io/sky-season-tree/>
- **独立仓库**：<https://github.com/Aaaa5458/sky-season-tree>
- 本项目为独立新建的同人致敬作品，不与旧项目 `warm-winter-christmas-tree` 共享代码或资源；「光遇」相关作品与元素版权归原版权方所有，仅作非商业互动展示。

---

## 效果预览

![主视觉封面](public/sky/og-cover.jpg)

| 素材联系表（31 枚季节项链圆章 + 光之翼） |
| --- |
| ![季节项链圆章](docs/assets-contact-sheet.jpg) |

> 桌面端 / 手机端实测截图见 `docs/preview-desktop.png`、`docs/preview-mobile.png`。

## 核心特性

### 1. 主视觉与首屏加载
- **全屏主视觉加载门**：打开页面先以 `sky/hero.webp` 主视觉铺满封面（手机竖屏自动使用柔焦铺底 + 居中展示），叠加「光遇 · 季节星河树 / SKY · SEASON STAR TREE / 一路有光 · 所遇皆星河」与进度条。
- **加载与动画严格互锁**：加载期间 3D 渲染循环暂停，破屏祝福与开场动画均不启动；33 项星火素材（主视觉 + 光之翼 + 31 枚圆章，约 0.36MB）就绪后遮罩先卸载，120ms 后再启动 3D 开场，任何时刻不会同时看到「加载中」与「开场动画」。
- **自动重试与弱网兜底**：素材加载失败时单张指数退避重试，首轮用尽后每 4.5 秒后台静默重试；极端弱网 10 秒自动进入，未完成的星火继续后台补上；轻触/点击遮罩可立即进入。

### 2. 3D 季节星河树
- **红金银河场景**：深酒红夜空 + 暖白/金/玫红星点，缓缓上浮的金色星火微尘；11 层纯粒子树体（标准档 4.8 万 / 极致档 8.2 万粒子）以香槟金、珊瑚红、玫红、象牙白渐变构成。
- **金色轮廓光与丝带**：11 层金色轮廓光带与灯珠、金色极光飘带 + 4 条红金丝绸缎带螺旋缠绕，14.2 秒星河创生开场（原点聚能 → 星盘光环 → 螺旋生长 → 光之翼点亮 → 拉远定格）。
- **31 枚季节项链圆章挂饰**：从主视觉图逐枚裁切的 `season-01 … season-31` 圆章以 Sprite 形式分布在 11 层树体上，始终面向镜头、带暖金光晕，随开场由下至上依次浮现，成树后缓慢呼吸浮动。
- **光之翼树顶**：主视觉顶部的光之翼徽记作为树顶 billboard，在 10.2–11.8s 点亮并伴随暖金 corona 与十字星芒；纹理加载失败时自动重试并回退到程序化光翼。
- **星环云舟底座**：树底为金色光环星盘与漂浮星灯。

### 3. 破屏祝福、许愿星与自定义编辑
- **破屏祝福**：进入后祝福语从屏幕正中心由远及近撞出（放大回弹 + 闪光 + 冲击波环 + 金色粒子），随后定格散开、全部就位后淡出；手机竖屏自动改为居中竖排大字。
- **许愿星**：默认 8 条、上限 12 条 Sky 主题祝福（≤24 字/条），酒红底金边牌面环绕树身分层呼吸浮现。
- **✍ 写祝福 / 编辑祝福**：左下角「✍ 写祝福」胶囊按钮（快捷键 `W`）或控制面板入口打开编辑器：逐条修改、新增、删除、恢复默认、一键复制；改动即时反映到许愿星与下次破屏文字，并写入 `localStorage`（`sky-season-wish-stars-v1`）。

### 4. 音乐盒、贺卡与星愿礼盒
- **♪ 星铃音乐盒**：点击按钮或按 `M`，用 WebAudio 振荡器实时合成原创五声音阶摇篮曲（约 27.6 秒循环，八音盒 / 风铃音色，无需音频文件）；首次点击/触摸页面时自动尝试启动（被浏览器策略拦截时保持关闭，不报错）。
- **💌 保存贺卡**：点击「保存贺卡」或按 `S`，抓取当前 3D 画面合成为 1080 宽 PNG：酒红渐变压暗 + 双层金线边框 + 光之翼徽记 + 衬线金标题「光遇 · 季节星河」+ 副标 + 最新祝福 + 日期 + 暖金星点，文件名 `光遇季节星河树-贺卡-YYYY-MM-DD.png`。
- **🎁 星愿礼盒**：可把当前树身回忆/背景素材一键导出为 `.starbox` 礼盒文件，发给好友后在页面「导入星愿礼盒」即可还原（仅本应用 `sky-season-tree` 标识的文件可识别）。

### 5. 可自定义的回忆挂卡（默认不显示照片卡）
- **默认无内置照片/视频**：不会出现旧项目素材，也没有英文占位卡；`mediaItems` 默认空数组，树上只呈现 31 枚季节项链圆章与星灯饰件。
- **上传光遇回忆**：控制面板「上传光遇回忆」或左下角「＋ 上传回忆」可一次多选本地图片/视频，卡片会挂在树上；点击树上卡片可在**原位置**面向镜头平滑放大，再次点击/空白处/`Esc` 缩回；浏览器本地 IndexedDB（`sky-season-tree-media`）持久化。
- **失败自动重试**：自定义图片/视频加载失败时显示中文骨架占位（「正在加载回忆…」「网络波动，正在重试…」等）并自动退避重试，成功后自动替换；视频封面生成失败同样后台重试。

### 6. 项链图鉴、画质与手势
- **🖼 项链图鉴**：HUD 悬浮按钮/控制面板打开全屏图鉴，查看上传原图「光遇的季节项链」与说明「31 枚季节印记与光之翼 · 主视觉原图」，点遮罩或 `Esc` 关闭。
- **画质档位**：自动 / 标准高清 / 极致；`?lite=1` 或控制面板切换省电模式（跳过泛光后期、降低粒子与 DPR）。
- **MediaPipe 手势（可选）**：开启摄像头后张开手掌散开星火、握紧拳头聚合星树、移动手腕控制旋转与俯仰；默认关闭、不会预加载模型，不影响首访速度。
- **PWA**：`manifest.webmanifest` 配置图标、主题色与独立窗口显示，支持「添加到主屏幕」。

## 快速开始

环境要求：**Node.js 18+**（推荐 LTS）与支持 WebGL 的现代浏览器。

```bash
git clone https://github.com/Aaaa5458/sky-season-tree.git
cd sky-season-tree
npm ci
npm run dev               # 本地开发 http://localhost:5173
npm run build             # 生产构建 -> dist/
npm run preview           # 预览构建结果
npm run build:standalone  # 离线单文件 -> artifacts/光遇季节星河树-离线单文件.html
```

> `public/sky/` 即成品素材，克隆仓库后 `npm ci` 可直接构建。首次部署由 GitHub Actions 完成仓库初始化（见下方「部署」一节）。

## 交互控制、快捷键与 URL 参数

- **触摸 / 鼠标**：单指 / 左键拖拽旋转、双指 / 滚轮缩放；轻点树上回忆挂卡原位放大；加载门轻触即跳过加载进入。
- **快捷键**：
  - `Space`：开场时跳过开场；成树后切换「散开星火 / 聚合星树」
  - `R`：从 0s 重播完整星河创生开场
  - `W`：打开写祝福 / 编辑祝福
  - `M`：星铃音乐盒开 / 关
  - `S`：保存贺卡
  - `H`：隐藏 / 显示右下角 HUD
  - `Esc`：将原位放大的挂卡缩回 / 关闭弹窗
- **URL 参数**：
  - `?skipIntro=1`：跳过加载门与开场，直接进入成树交互模式
  - `?clean=1`：开局隐藏全部 HUD
  - `?t=8.0&freeze=1`：跳转并定格在开场时间轴第 8.0 秒（`freeze=1`）
  - `?lite=1`：省电模式

## 自定义主视觉与素材

- `public/sky/hero.webp`：主视觉与加载封面（1200×1074，约 104KB）
- `public/sky/season-necklace.jpg`：项链图鉴原图（1260×1128）
- `public/sky/icons/season-01.webp … season-31.webp`：树身 31 枚季节圆章（192×192 透明圆外 WebP）
- `public/sky/icons/wing.webp`：树顶光之翼徽记（256×256 透明底）
- `public/sky/icons/manifest.json`：31 枚圆章在原图的裁切坐标记录
- 替换 `public/sky/` 下素材后重新 `npm run build` 即可；`npm run build:standalone` 会把主视觉、光之翼、31 枚圆章与项链原图一并内嵌进离线单文件。

## 目录结构

```text
sky-season-tree/
├── .github/workflows/deploy.yml   # GitHub Actions：拉取/校验源码 -> npm ci -> 构建 -> 发布 GitHub Pages
├── docs/
│   ├── assets-contact-sheet.jpg   # 31 枚圆章 + 光之翼联系表
│   └── preview-*.png              # 桌面 / 手机端实测截图
├── public/
│   ├── favicon.png / icons/       # 站点与 PWA 图标
│   ├── manifest.webmanifest       # PWA 清单
│   └── sky/
│       ├── hero.webp              # 主视觉（加载封面）
│       ├── season-necklace.jpg    # 项链原图（图鉴）
│       ├── og-cover.jpg           # 社交分享封面
│       └── icons/                 # 31 枚季节圆章 + wing.webp + manifest.json
├── scripts/
│   └── build-standalone.mjs       # 离线单文件构建
├── src/
│   ├── components/
│   │   ├── SeasonPendants.tsx     # 31 枚季节项链圆章 3D 挂饰
│   │   ├── TopStar.tsx            # 树顶光之翼徽记 + 星芒
│   │   ├── TreeDecorations.tsx    # 星灯、彩球、星饰、星环云舟底座
│   │   ├── TreeFoliage.tsx        # 粒子树体（红金配色）
│   │   ├── CosmicGenesisFX.tsx    # 星河创生：光球/星盘/轮廓光带/金色缎带
│   │   ├── CosmicBackdrop.tsx     # 星空与上浮星火微尘
│   │   ├── OpticalFlares.tsx      # 暖金星芒
│   │   ├── PhotoOrnaments.tsx     # 自定义回忆挂卡、原位放大、中文骨架重试
│   │   ├── CameraDirector.tsx     # 14.2s 样条运镜与自动旋转
│   │   ├── WishStars.tsx / WishEditor.tsx / BlessingBurst.tsx
│   │   ├── GestureController.tsx  # MediaPipe 手势（可选）
│   │   └── WarmWinterVideoBackdrop.tsx # 自定义背景视频投影（默认无视频）
│   ├── config/
│   │   ├── theme.ts               # 红金星夜色板
│   │   ├── skyAssets.ts           # 素材路径与加载门清单
│   │   └── treeConfig.ts          # 树体几何、色板映射与 14.2s 时间轴
│   ├── utils/
│   │   ├── musicBox.ts            # 原创五声音阶星铃音乐盒
│   │   ├── poster.ts              # 红金贺卡合成
│   │   ├── giftBox.ts             # 星愿礼盒导出/导入
│   │   ├── localMediaStore.ts     # IndexedDB 回忆素材持久化
│   │   └── resilientMedia.ts      # 加载重试工具
│   ├── App.tsx                    # 主场景、加载门、祝福/上传/图鉴/贺卡/音乐交互
│   └── main.tsx
├── index.html
├── package.json
└── vite.config.ts
```

## 部署（GitHub Pages）

1. 推送到 `main` 分支后，`.github/workflows/deploy.yml` 自动执行：
   - 若仓库尚未包含完整源码（首次初始化提交），先在 `Bootstrap` 步骤下载完整源码与素材包并解压，随后由 Action 自动回写提交到 `main`（提交信息带 `[skip ci]`，不会触发循环），使仓库从此自包含；
   - 然后 `npm ci` → `npm run build` → `configure-pages` → `upload-pages-artifact` → `deploy-pages`。
2. 首次发布需仓库启用 GitHub Pages：工作流内 `actions/configure-pages@v5` 带 `enablement: true` 会自动尝试开启；若仓库策略不允许，请进入 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions** 后手动重跑 workflow。
3. 部署完成后访问：<https://aaaa5458.github.io/sky-season-tree/>。

## 致谢与版权说明

- 3D 粒子树 / 镜头 / 许愿星等工程底座参考并改编自开源项目 [moleculemmeng020425/christmas-tree](https://github.com/moleculemmeng020425/christmas-tree) 及先前的 React/Three.js 复刻工程，源代码基于 **MIT License** 开源（见 [LICENSE](LICENSE)）。
- 站点主视觉「光遇的季节项链」由用户上传提供；「光遇」及相关标识、形象版权归原版权方所有，本项目为非商业同人致敬作品，请勿将相关素材用于商业用途。
