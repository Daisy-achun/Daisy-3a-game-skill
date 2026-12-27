# 在 Codex 里使用

流程、标准和工具与别处完全相同，只有下面这些操作方式不同。以 Codex CLI 0.180.0 在 Linux 上实测；macOS、Windows、IDE 和网页版没有测过，行为不同时以实际提示为准。

## 开工前三件事

1. **看清权限。** 起项目要联网装依赖，截图要启动 Chromium。断网沙箱里 Chromium 起不来（系统调用被禁，换启动参数没有用）。
   - 沙箱已联网：全部命令直接在沙箱里跑，不必申请。
   - 沙箱断网：对 `new_game.sh`、`node tools/...` 用 `sandbox_permissions: "require_escalated"` 申请，`justification` 写一句用途，并给 `prefix_rule`：`["node", "tools/shot.js"]`、`["node", "tools/moments.js"]`、`["node", "tools/check.js"]` 等，用户批一次即可。只有 `build.js` 和 `tools/balance.js` 断网也能跑。
   - 用户嫌反复批准，就告诉他可以在 `~/.codex/config.toml` 加下面这段（由他决定，不要替他改），代价是沙箱里的命令都能联网：

```toml
default_permissions = "game"

[permissions.game]
extends = ":workspace"

[permissions.game.network]
enabled = true
```

2. **确认能拍照。** `node tools/setup.js`，没有浏览器会自动装 Playwright 和 Chromium。看到 READY 才继续。
3. **确认能看图。** 用 `view_image` 打开 `out/setup.png`，说出画面里有什么。看不到图时，画面标准无从谈起，要直接告诉用户，不要凭代码猜。

## 对应关系

| 流程里说 | 在 Codex 里 |
|---|---|
| 打开图片看 | `view_image`，路径用绝对路径。先看拼图总表，再看有问题的单张 |
| 并行分工 | `spawn_agent`，`fork_turns: "none"`，任务书按 `team.md` 模板写全，因为它看不到之前的对话。没有这个工具就自己按模块顺序做 |
| 独立评审 | 新开一个 `fork_turns: "none"` 的代理，只给图片路径和 `review.md` 里那段提示词，不给解释 |
| 等长命令 | 命令默认约 10 秒就先返回。返回 session_id 说明还在跑，用 `write_stdin` 空输入继续等到有退出码。没等到结果不算通过 |
| 交付 | 没有 artifact 时给出 `dist/index.html` 的绝对路径，请用户双击打开 |
| 提交 git | `.git` 在沙箱里可能只读，提交失败就申请一次；拿不到批准也不影响做游戏 |

## 容易走样的地方

- 不要做完能跑的版本就收尾。第 3 步的四轮和第 5 步的评审是画面差距的主要来源。
- 不要用文字描述代替看图，不要因为 `check.js` 全过就说画面达标。
- 上下文快满或中断前，把进度写进 `docs/PROGRESS.md`：做到哪一步、最近一轮分数、剩下最差的三处、下一步。接手时先读它。
- 结束前必须跑 `node tools/done.js`，它不通过就还没做完。
