# 给接手这个项目的 AI

这是用 3a-game 流程做的浏览器 3D 游戏。先读 `docs/DESIGN.md`、`docs/PROGRESS.md`（有的话）和 `README.md`。

- 改画面后必须截图并打开图片看：`node tools/shot.js`，多张用 `--views`。
- 改规则后跑 `node tools/balance.js`；改镜头后跑 `node tools/subject.js`；改界面后跑 `node tools/screens.js` 并看图。
- 里程碑跑 `node tools/check.js`；宣布完成前跑 `node tools/done.js`，不通过就是没做完。
- 浏览器起不来：先 `node tools/setup.js`；若是沙箱限制，申请在沙箱外运行同一条命令。
- 原创：不使用现成作品的名字、角色和造型；不下载素材。随机一律用 `rng('名字')`。
- 如实写通过、没通过、没测试。
