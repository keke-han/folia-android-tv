# Folia TV · 安卓电视遥控器优化版

**非原创、非官方二次开发项目。** 本项目基于 [whycfawa/folia-android](https://github.com/whycfawa/folia-android) 的 Android 移植版，继续针对 **Android TV / 安卓电视盒子和遥控器** 优化；原始 Folia 来自 [chthollyphile/folia-major](https://github.com/chthollyphile/folia-major)。感谢两级上游作者及所有贡献者。

原项目提供以桌面和 Web 为主的音乐与歌词体验；Android 移植版提供安卓容器与平台桥接。本分支重点解决大屏电视上焦点难找、设置选不到、键盘误弹出和播放操作不顺手的问题。它不是三星 Tizen 原生应用，三星遥控器通过盒子或 HDMI-CEC 使用时，以安卓设备实际收到的按键为准。

当前版本 **1.0.13（TV 测试版）** · Android **7.0+（API 24）** · 独立包名 `top.izuna.foliamajor.tv` · 桌面名称 **Folia TV**。

[下载 1.0.13 APK](https://github.com/keke-han/folia-android-tv/releases/download/v1.0.13/Folia-TV-1.0.13.apk) · [本版 Release](https://github.com/keke-han/folia-android-tv/releases/tag/v1.0.13)

[遥控器与构建详解](ANDROID_TV.md) · [版本记录](CHANGELOG.md) · [安全与隐私](SECURITY.md) · [第三方许可](THIRD-PARTY-NOTICES.md) · [保留的上游 README](README_UPSTREAM.md)

**1.0.13 歌单浏览与播放器**

- 歌单默认采用唱片长廊，左右逐首浏览，上下跳 10 首。经典列表上下逐首，左右翻页。确认键播放，保留原有六边形星图。
- 沉浸式歌词完整显示封面，背景随封面取色，突出当前歌词。
- Hi-Fi 音响提供左右声道电平表和 72 段频谱，支持经典彩虹、极光流彩和专辑取色。

在「设置 → 界面设置 → 播放后进入的视图」分别选择歌单浏览和播放器样式。选择 Hi-Fi 音响后即可切换频谱配色。播放主画面短按左右切歌，确认键暂停或继续。浏览时长按下键约 1 秒返回正在播放。

**1.0.11 设置改版** · 首页齿轮直达设置。左侧保留 9 个主分类，搜索可直达子项。黄色框表示遥控器焦点，绿色标记当前选择。

## 界面预览

以下为 1.0.13 电视模式实播截图，使用演示歌单和测试音频。

![Hi-Fi 经典彩虹](docs/screenshots/tv-113-rainbow.png)

| 极光流彩 | 专辑取色 |
| --- | --- |
| ![极光流彩](docs/screenshots/tv-113-aurora.png) | ![专辑取色](docs/screenshots/tv-113-album.png) |
| 唱片长廊 | 经典列表 |
| ![唱片长廊](docs/screenshots/tv-113-flow.png) | ![经典列表](docs/screenshots/tv-113-list.png) |

![沉浸式歌词](docs/screenshots/tv-113-lyrics.png)

![Folia TV 1.0.11 设置首页](docs/screenshots/tv-settings-111.png)

上图为 1.0.11 电视模式截图。下方封面柔光示例来自 1.0.8，其余通用界面示例来自 1.0.6，使用演示歌单、原创示例歌词与抽象封面，在浏览器电视模式中截取。点击图片可查看原图。

**1.0.8 封面柔光**：完整显示专辑封面，保留轻微虚化和边缘淡出；支持自定义图片与独立的模糊、压暗调节。通用、莫奈、漫游也改为完整适配封面。

![Folia TV 1.0.8 完整封面柔光背景示例](docs/screenshots/tv-soft-cover.png)

**全屏歌词播放**：保留主画面原文歌词，播放控制栏闲置后淡出。

![Folia TV 全屏歌词播放示例](docs/screenshots/tv-player.png)

| 遥控器播放控制 | 曲库与歌单选择 |
|---|---|
| [![上下键唤出播放栏，黄色焦点框突出当前按钮](docs/screenshots/tv-controls.png)](docs/screenshots/tv-controls.png) | [![曲库中间卡片放大，黄色焦点框清楚标记当前选择](docs/screenshots/tv-library.png)](docs/screenshots/tv-library.png) |
| 上下键唤出控制栏，确认暂停或继续；主画面短按左右切歌。 | 方向键选择卡片，确认打开；长按下键返回正在播放。 |

| 歌词动画与实时预览 | 背景缩略图与选择 |
|---|---|
| [![歌词设置左侧分类、右侧动画缩略图和实时预览](docs/screenshots/tv-animation-settings.png)](docs/screenshots/tv-animation-settings.png) | [![六种背景的效果缩略图与遥控器焦点](docs/screenshots/tv-background-settings.png)](docs/screenshots/tv-background-settings.png) |
| 分类放在左侧，参数与效果图在右侧，焦点随遥控器移动。 | 背景保留效果示例，选项随焦点滚动到可见位置。 |

## 遥控器怎么用

| 场景 | 按键 | 操作 |
|---|---|---|
| 播放主画面 | 左 / 右 | **短按一次**：上一首 / 下一首；按住不连续跳歌 |
| 播放主画面 | 中间确认键 | 暂停 / 继续播放 |
| 播放主画面 | 上 / 下 | 唤出播放控制栏，默认选中暂停按钮 |
| 播放控制栏 | 下 | 从按钮进入进度条；再次向下回到主画面 |
| 进度条已选中 | 左 / 右 | 后退 / 前进 5 秒，此时不切歌 |
| 浏览、歌曲列表、设置 | 长按下键约 1 秒 | 返回正在播放页，保留歌曲、进度和暂停状态 |
| 普通页面 | 上下左右 / 确认 | 移动焦点 / 打开选项；左右键不会切歌 |
| 设置侧栏 | 上下 / 右或确认 | 选择分类 / 进入参数；左边界返回分类 |
| 设置侧栏 | 左 | 进入底部“正在播放”；上键可回到之前控件 |
| 搜索与文字框 | 确认 / 返回 | 开始输入并弹键盘 / 结束编辑，经过输入框不会弹键盘 |
| 歌单 / 曲库 | 确认 / 返回 | 打开当前放大卡片或播放歌曲 / 回到上一页 |
| 任意普通页面 | 返回 | 返回上一层；在首页退出应用 |

长按下键在文字编辑、展开的下拉框及阻塞式弹窗中让位于当前操作。需要先结束编辑或关闭弹窗。底部“正在播放”入口仍然保留；只打开播放页，不会重新从头播放。

播放页的按钮和进度条闲置约 **3 秒淡出**，暂停时也会淡出；按上或下重新显示。退出到桌面或切换应用会暂停并保存位置，重新进入保持暂停，按确认继续。强制断电等异常中断可能只能恢复到最近一次成功保存的位置。

## 电视版做了什么

- 设置和歌词样式分类改为左侧列表，方向键可以到达各项，参数随焦点滚动。
- 保留动画与背景的效果缩略图和实时预览，不把原有效果功能删掉。
- 提供七种背景；新增封面柔光，完整适配封面并可上传自定义图片，参数可随外观配置导入导出。
- 使用明显的黄色焦点框；歌曲网格只突出当前卡片，避免整块画布多余白框。
- 曲库与歌单进入时优先聚焦中间放大的卡片，返回键直接返回。
- 支持确认键播放暂停、主画面左右切歌和长按下返回正在播放。
- 电视版默认仅显示主画面原文歌词，关闭下方重复的歌词预览/翻译黑框；英文歌词仍显示英文。
- 安卓网页背景和模组嵌入采用无脚本沙箱：可显示静态 HTML/CSS/图片，依赖 JavaScript 的网页动画或登录交互可能无法显示；内置歌词动画和其他背景不受影响。
- 遥控器按键立即响应并限制重复频率；实际流畅度取决于电视性能、WebView 和所选动画。

## 安装与更新

本仓库的 APK 以 [Releases](https://github.com/keke-han/folia-android-tv/releases) 中明确标注的附件为准；源码仓库不存放安装包。请勿从上游电脑版下载链接寻找 TV APK。

下载 APK 后，通过 U 盘或电视支持的安装方式侧载，并仅为本次安装授权可信来源。电视版独立安装，不覆盖原 Android 版；首次使用需要重新登录或导入设置。在线音源需要网络，音乐服务是否可用受地区、账户和平台接口变化影响。

当前本地测试 APK 使用调试签名。覆盖更新必须同时满足 **同包名、同签名且 versionCode 递增**；其他开发者或 CI 生成的调试 APK 通常无法直接覆盖此包。不要卸载来解决签名冲突而未先备份设置。公开正式签名安排见 [构建与发布](docs/TV_RELEASE.md)。

## 从源码构建

需要 Node.js 24+、JDK 21、Android SDK Platform 36.1，以及 Android 工程要求的 Build Tools。先配置 `JAVA_HOME` 和 `ANDROID_HOME`；不要把本机路径或签名凭据提交仓库。

```sh
npm ci
npm run build:android:tv
```

输出：`android/app/build/outputs/apk/debug/app-debug.apk`。更多调试、验证及 Windows 命令见 [ANDROID_TV.md](ANDROID_TV.md)。

## 来源、许可与反馈

- 原始项目：[chthollyphile/folia-major](https://github.com/chthollyphile/folia-major)。
- 直接基础：[whycfawa/folia-android](https://github.com/whycfawa/folia-android)。Android 移植说明保留于 [ANDROID_PORT.md](ANDROID_PORT.md)。
- 本 TV 分支：遥控器导航、电视布局、输入交互、播放控制和生命周期优化。原作者并未为此分支提供官方背书或维护承诺。
- 代码继续使用 **AGPL-3.0**，完整原文见 [LICENSE](LICENSE)。保留既有版权和第三方声明，不附加“禁止商用”等代码许可限制。分发修改版时请履行适用的源码提供、许可及署名义务。
- 音乐、歌词、封面及第三方服务的权利归各自权利人，代码许可不授予其使用权；请遵守服务条款和适用规则。

反馈请到 [本仓库 Issues](https://github.com/keke-han/folia-android-tv/issues)，提供版本、安卓设备型号、Android/WebView 版本和按键复现步骤。不要把 TV 分支特有问题发给上游，也不要公开账号、Cookie、Token、个人二维码或家庭照片。
