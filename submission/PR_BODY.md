- [x] 只新增了一个文件 `data/plugins/JesBrian__dsh-theme-qanta-hud.yml`，整个投稿就是这一个文件。
- [x] 仓库的 `package.json` 声明了 `dsh.bundle`（`dsh.bundle.patch: ./cordis.patch.yml`，浏览器半边声明在 `dsh.client`）。
- [x] 仓库创建于 2026-12-08，已满 1 天。
- [x] `category: theme` —— 这是一个界面主题。
- [x] 描述只说明插件做什么，没有营销词。
- [x] 为仓库添加了 `dsh-plugin` topic。

**主题包 `dsh-theme-qanta-hud` 1.2.0**（MIT；无安装脚本、不联网；唯一依赖 `@deepseek-ai/schemastery`，即 DSH 自带的设置页 schema 库）。

- **启动画面** —— Host 半边通过 `webserver/index-inject` 注入。页面加载时播放 HUD 展开动画（WebM/MP4），播完停在对应的静帧上，`#root` 挂载后淡出；任意按键或点击可跳过；开启「减少动态效果」时直接显示最后一帧；脚本没有运行时由 CSS 兜底隐藏。
- **插件加载画面** —— 往 `<head>` 注入一段样式，给外壳自带的 `[data-dsh-boot]` 加载画面换上同一张背景。
- **配色** —— Client 半边用 `ctx.theme.overrideTokens` 覆盖一组令牌（`{ light, dark }` 成对）：深色模式为深蓝底、天蓝（`#7DD3FC`），浅色模式为日光变体。底层背景令牌半透明，卡片、菜单和弹层保持不透明。
- **壁纸** —— 注入 `<style>` + `html[data-qanta-hud]`，两层固定在界面背后：待机驾驶舱，以及一层淡淡的已展开 HUD。进入会话后只显示待机驾驶舱；空白首页 HUD 变亮，中央圆环框住输入框。外壳挂载后壁纸整体柔和模糊（强度来自 `blur` 设置，0 = 清晰），并叠加天蓝呼吸光晕（纯 CSS）。浅色模式反转画面。
- **侧边对话** —— 右侧栏的 sidechat 面板同样透出驾驶舱壁纸。中间栏只叠了「外壳底 + 会话根」两层半透明底色，侧聊区原本多叠了两层（macOS 右列、dockkit 面板），壁纸被压没；侧聊打开时把多出的容器底色清成透明，两边观感一致。
- **设置** —— 组合包页面上有四个选项，均为中文说明：对话背景 `chatBackground`（`menu` / `hud` / `off`）、不透明度 `veil`（底色盖住壁纸的程度）、壁纸模糊度 `blur`（0–20 px，首页与会话都生效）和 `boot`（是否播放启动动画）。

声明了 `dsh.bundle.patch` 与 `dsh.client`，兼容范围 `engines.dsh: >=0.2.2-rc.3`（无上界限制），已在 DSH `0.3.0-rc.1` 与 `0.4.0-alpha.1` 上核对：`webserver/index-inject` 注入行、`ctx.theme.overrideTokens` 客户端主题接口、会话根的 `data-phase` 与侧聊面板的 `data-sidechat` 标记在 0.4 上均未变（设置页四个选项均可读取）。需要 Web 外壳（桌面版或 `dsh --profile web`）。安装：`dsh plugin add github:JesBrian/dsh-theme-qanta-hud`。

素材说明：驾驶舱壁纸与启动画面取自参考视频 `BV1C8Nqe1EP8`（EXAlexChen，哔哩哔哩），已去除水印；配色与界面样式为原创 CSS。高达00 与 00 Qan[T] 的商标归其权利人所有，本主题是非官方的同人作品。
