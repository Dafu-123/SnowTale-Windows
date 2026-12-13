# ❄︎ SnowTale for Windows

原版 [zeyu-snowtale/SnowTale](https://github.com/zeyu-snowtale/SnowTale) 是 macOS 专用的 Swift + SpriteKit 桌面飘雪应用。本项目用 **Electron** 把它移植到 Windows：全屏透明悬浮层 + Canvas 渲染下雪与桌面宠物，可打包成 `.exe`。

> 目标系统：Windows 10 / 11（x64）。开发机需要安装 [Node.js](https://nodejs.org/) 18+。

## 📦 下载与安装（推荐）

无需搭建任何开发环境，直接下载编译好的安装包即可。

1. 打开 [Releases 页面](https://github.com/Dafu-123/SnowTale-Windows/releases/latest)，下载最新的 **`SnowTale-*.exe`**。
2. 双击运行，按安装向导一路「下一步」（可改安装目录、创建桌面 / 开始菜单快捷方式）。
3. 装好后任务栏右下角会出现雪花图标 ❄︎，桌面随即开始飘雪；左键点图标打开设置面板。

> **⚠️ 首次运行提示（SmartScreen）**：本项目是**未签名**的开源应用，Windows 会弹出「Windows 已保护你的电脑」。这是未签名应用的正常现象（并非病毒）：点 **更多信息 → 仍要运行** 即可正常打开。

> **想要免安装的便携版？** 见下方「快速开始」里的 `npm run dist:portable` 自行打包，后续 Release 也会陆续提供。

## ✨ 已实现的功能

- **三层景深飘雪**：柔光圆雪粒 + 六角冰晶混飞，带透视缩放、风向、阵风起伏与落地暖金微闪。
- **真实积雪**：雪花落在**任务栏顶部**（相当于 macOS 的 Dock）与**屏幕底部**，按高度图自然堆成雪堆、越积越厚。
- **雪球与雪人**：在积雪上按住拖拽滚雪球（越滚越大），三颗雪球叠放自动合成戴胡萝卜鼻子与红围巾的小雪人。
- **6 位圣诞桌面伙伴**：小狗 / 企鹅 / 麋鹿 / 姜饼人 / 北极熊 / 小精灵，在任务栏上散步，可拖拽甩飞、吸附侧壁（每种 0–3 只）。
- **4 款涂装铲雪车**：经典黄 / 圣诞红 / 姜饼糖 / 冰晶雪，可调速度与自动间隔，经过时铲平积雪；积雪过满会自动出车。
- **圣诞老人与驯鹿雪橇**：定时高空飞过并抛撒礼物，可手动“驾临”或“放飞”，可选铃声。
- **顶部彩灯串**：4 种配色、呼吸闪烁；**圣诞树**：任务栏两侧 / 屏幕底部摆放。
- **圣诞八音盒**：内置 5 首 CC-BY 4.0 原声圣诞曲目（Kevin MacLeod），支持导入本地 MP3 / M4A / WAV，可随机播放、调音量。
- **系统托盘图标**：左键开合设置面板，右键菜单暂停/退出；**开机自启**、**省电模式**、**全屏避让**（可选，检测到全屏应用时自动隐藏）。

## 🚀 快速开始

```bash
# 安装依赖
npm install

# 开发运行（直接在桌面上飘雪）
npm start

# 打包成 Windows 安装包（输出到 release/）
npm run dist

# 只生成免安装便携版 .exe
npm run dist:portable
```

> 打包命令在 Windows 上运行最省事；也可在 macOS 上用 `npm run dist` 交叉打包 Windows（无需额外工具，图标会自动转换）。

> **macOS 开发环境提示**：若在 Mac 上 `npm start` 无法启动、系统提示无法打开并把 Electron 移入废纸篓（Gatekeeper 拦截未签名 dev 二进制），执行一次：
> ```bash
> bash scripts/fix-electron-mac.sh
> ```

## 🕹️ 使用说明

运行后，任务栏右下角出现常驻雪花图标：

- **左键点击图标**：打开/收起设置面板（点面板外任意位置或按 `Esc` 收起）。
- **右键点击图标**：暂停/继续下雪、打开面板、退出。
- 面板内可实时调节下雪强度、雪花大小、风向、积雪厚度、音乐、伙伴、铲雪车、彩灯、圣诞树等。
- 拖拽滚雪球叠三层成雪人；点击桌面伙伴即可拖起来甩飞。

## 📁 目录结构

```text
.
├── main/                    # Electron 主进程
│   ├── main.js              # 悬浮窗 / 托盘 / 面板 / IPC / 开机自启
│   ├── settings.js          # 设置与每日统计持久化（JSON）
│   └── fullscreen.js        # Windows 全屏检测（PowerShell + user32，按需轮询）
├── preload/preload.js       # contextBridge 暴露的安全 API
├── renderer/
│   ├── index.html           # 悬浮层（下雪/积雪/宠物/铲雪车/圣诞老人）
│   ├── settings.html        # 设置面板
│   ├── css/settings.css
│   ├── js/                  # config / snow / drift / pets / snowman / festive / music / renderer
│   └── assets/music/        # 5 首内置圣诞 MP3
├── build/icon.png           # 应用图标（electron-builder 自动转 .ico）
└── scripts/make_icon.py     # 重新生成雪花图标
```

## ⚠️ 与原版 macOS 的差异

- **“雪花堆积在每个应用窗口顶部”尚未实现**（原版依赖 macOS 的窗口枚举 API，Windows 需 Win32 枚举窗口，属二期）。
- 桌面伙伴的**降落伞、侧壁攀爬、云梯、雪球大炮**等高级互动在首版做了简化，保留“散步 + 拖拽甩飞”。
- 任务栏仅支持**底部 / 顶部**定位的横向任务栏（这是 Windows 的默认形态）；左右侧任务栏暂未适配。
- 屏保（圣诞木屋实景）未移植。
- 多显示器首版默认只覆盖主显示器。

## 📜 许可与鸣谢

- 代码基于原项目的 [MIT License](LICENSE) 移植。
- 内置 5 首圣诞曲目由 **Kevin MacLeod** ([incompetech.com](https://incompetech.com/)) 创作，基于 **CC BY 4.0** 许可免费使用。
- 桌面飘雪创意源自 [yike-shi/WINTER_IS_COMING](https://github.com/yike-shi/WINTER_IS_COMING)。
