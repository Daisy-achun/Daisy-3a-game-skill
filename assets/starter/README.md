# 底座说明

`npm i` 后 `node build.js` 得到 `dist/index.html`，双击就能玩。three.js 0.180（MIT），打包用 esbuild。

## 文件

| 文件 | 职责 | 新游戏里怎么办 |
|---|---|---|
| `src/main.js` | 模块和顺序 | 加自己的模块 |
| `src/core/app.js` | 启动、每帧顺序、阴影、`window.__g` | 基本不动 |
| `src/core/env.js` | 一天的光，一张表 | 改 KEYS 定全作气氛 |
| `src/core/look.js` | `surface()` 材质、雾、风、`merge()` | 所有表面都用它 |
| `src/core/post.js` | 泛光、曲线、调色 | 最后微调 |
| `src/core/quality.js` `input.js` `jobs.js` `rng.js` `bus.js` | 画质、输入、分批任务、随机、事件 | 基本不动 |
| `src/mods/world.js` | 地形、天空、水 EXAMPLE | 换。保留 `height(x, z)` |
| `src/mods/flora.js` | 草和树 EXAMPLE | 换或删。`trees` 供碰撞用 |
| `src/mods/controller.js` | 移动，纯计算 | 改数值或换移动方式 |
| `src/mods/hero.js` | 主角 EXAMPLE | 必换 |
| `src/mods/camera.js` | 跟随镜头，含竖屏 | 按游戏调 |
| `src/mods/play/rules.js` | 规则，不碰画面 EXAMPLE | 必换 |
| `src/mods/play.js` | 把规则画出来 EXAMPLE | 必换 |
| `src/mods/audio.js` `ui.js` | 声音、界面 EXAMPLE | 换旋律、文字、样式 |

引用 `flora.js` 的有 `main.js`、`controller.js`、`camera.js`、`play/rules.js`，删它时四处一起改。`env.hour` 可以是任何 0 到 24 的进度，不一定是钟点（室内版用它表示“点亮了多少”）。

## 室内版（`new_game.sh ... indoor`）

同一套 core 和工具，换了一座带墙的空间站做样例。多出来的东西：

| 文件 | 职责 |
|---|---|
| `src/mods/plan.js` | 平面图唯一数据源，纯计算：`sdf(x,z)` 到墙的距离（负数在屋内）、`roof` 顶高、`solids` 家具、`way` 先往哪走、`path` 走过去多远、`keepIn` 推出墙。主角、镜头、规则、机器人共用。**改关卡先改这里** |
| `src/core/look.js` | 多了最多 25 盏灯的一次循环（`LP` 位置和强度、`LC` 颜色）、头灯、主角在灯下的解析影子、地板接缝。`PLAN` 里的距离函数要和 `plan.js` 一致 |
| `src/mods/lamps.js` `air.js` | 灯具和光束 |
| `src/mods/camera.js` | 窄处自动转向有空间的一侧，太近时看主角中段并放宽视野，结尾镜头 |

封闭建筑必须整个落在 `ctx.shadow.half` 之内，范围外一律算作受光。样例全部是另一个游戏的内容，要换掉。

## 模块

`{ name, say, async init(ctx), update(ctx, dt), late(ctx, dt), quality(ctx, L) }`。`ctx` 有 scene、camera、hero、cam、env、U、input、bus、jobs、quality、world、play、audio、phase（title / play / over）。

约定：米，y 向上，北是 -z；朝向 0 看北，正值向左；反照率用普通颜色值。

## 换玩法时必须保留的接口

- `play.begin(ctx, seed)` 开始一局；`play.round` 有 `taken`、`over`、`step()`。
- `play.progress(ctx)` 返回 `{ key, left }`：做成一件事 key 就变，left 是离当前目标几米。抽图靠它判断卡住。
- `play.forceEnd(ctx, win)` 用真实流程结束一局。
- `ctx.hero.h` 主角身高（米），默认 1.6。
- 界面类名 `.title .big`、`.over .big`、`.pad`；动作按钮的事件名在 `touch.js` 里（室外 `jump`）。
- `package.json` 的 `game.secs`：抽图时长，设成一局的 1.2 倍以上，结尾才会被抽到。

## 工具

| 命令 | 用途 |
|---|---|
| `node tools/shot.js --views v.json` | 指定机位，一次多张；`--strip 12@0.05` 看连续帧 |
| `node tools/moments.js --seed N` | 随机抽图，自动玩家在玩；报 STUCK 和 ERRORS |
| `node tools/balance.js --set life=20` | 不同水平的自动玩家，几秒出难度表 |
| `node tools/subject.js` | 主角完整入画的比例和镜头突跳次数，不渲染，很快；低于 90% 先修镜头再抽图 |
| `node tools/screens.js` | 带文字的标题、游玩、失败、成功，横竖各一组 |
| `node tools/join.js out/all.jpg a.png b.png` | 多张拼一张看 |
| `node tools/touch.js` | 真实触摸走完横竖屏全流程 |
| `node tools/load.js --slow 4` | 慢处理器上的打开时间 |
| `node tools/setup.js` | 查有没有能用的浏览器，没有就装 |
| `node tools/done.js` | 交付前最后一关：占位没换、没设计、没评审、检查过期都会拦下 |
| `node tools/check.js` | 以上全部并行 |

换了玩法后要同步改 `tools/player.js`（自动玩家的目标）、`balance.js`（各水平怎么玩、比什么）、`touch.js` 里动作按钮的事件。工具依赖 Playwright 和 Chromium，也能用本机的 Chrome 或 Edge（`GAME_BROWSER=路径` 可指定）。
