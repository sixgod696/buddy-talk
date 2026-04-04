# buddy-talk

让 Claude Code 的 Soup 伴侣在**自定义 API endpoint**（非 Anthropic 官方）下也能正常说话。

## 背景

Claude Code 的 Soup 伴侣（`/buddy`）在每轮对话结束后会生成一条气泡文字。但这个功能（`Dc8` 函数）内置了 `firstParty` 检查——只要 `ANTHROPIC_BASE_URL` 不是官方地址，就直接返回 `null`，导致气泡永远不出现。

本脚本将 `Dc8` 替换为调用 bundle 内已有的 `Av` 函数（与孵化 Soup 时走同一路径），绕过鉴权检查，让气泡跟着你自己配置的 API 走。

## 前提

- 已安装 Claude Code（`npm install -g @anthropic-ai/claude-code`）
- 已运行 `/buddy` 命令孵化了你的伴侣
- `companionMuted` 未设为 `true`
- Node.js ≥ 18

## 使用

```bash
# 打 patch（自动检测 cli.js 路径）
node patch.cjs

# 打 patch（手动指定路径，适用于自动检测失败时）
node patch.cjs "C:\Users\你的用户名\AppData\Roaming\npm\node_modules\@anthropic-ai\claude-code\cli.js"

# 回滚
node unpatch.cjs
```

打完 patch 后**重启 Claude Code**，发一条消息，等回复结束，Soup 会在右下角说话。

## 注意事项

- **版本锁定**：patch 针对特定版本的 `cli.js`（已测试：claude-code@2.1.91）。Claude Code 更新后需重新运行 `node patch.cjs`。
- **自动检测失败**：如果脚本报"找不到 cli.js"，用 `where claude`（Windows）或 `which claude`（Mac/Linux）找到路径后手动传入。
- **回滚**：备份文件为 `cli.js.bak`，`node unpatch.cjs` 一键恢复。

## 原理

原始 `Dc8` 函数会：
1. 检查 `Dq() !== "firstParty"` → 不是官方 API 直接返回 null
2. 检查 OAuth organizationUuid → 非 Anthropic 账户返回 null
3. 调用 `api.anthropic.com/api/organizations/.../claude_code/buddy_react`

替换后的版本：
1. 只检查 companion 是否存在、是否静音
2. 用 `Av()`（bundle 内部 API 调用函数）+你配置的 `ANTHROPIC_BASE_URL` 生成气泡文字
3. 静默处理所有错误，不影响正常使用
