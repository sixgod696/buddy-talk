# Buddy Talk 通用 Patch 指南

让 Claude Code 的 Soup 伴侣在**自定义 API endpoint**（非 Anthropic 官方）下也能正常说话。

---

## 原理概述

Claude Code 的 Soup 伴侣（`/buddy`）在每轮对话结束后会生成一条气泡文字。但原代码内置了 `firstParty` 检查——只要你的 `ANTHROPIC_BASE_URL` 不是官方地址，就直接返回 `null`，导致气泡永远不出现。

**解决思路**：将官方 buddy_react API 调用替换为 bundle 内已有的内部 API 调用函数，让它走你自己配置的 base_url 和 key，绕过鉴权检查。

---

## Step 1：定位目标函数

在 Claude Code 的 `cli.js` 中搜索关键字：

```
buddy_react
```

找到包含这个字符串的函数。函数特征：
- 是一个 async function
- 开头检查 `firstParty`（如 `if(Xxx()!=="firstParty")return null`）
- 调用 `/api/organizations/.../claude_code/buddy_react` 端点
- 返回 `reaction?.trim()||null`

记下这个函数的完整代码和函数名（不同版本可能不同）。

---

## Step 2：分析需要替换的检查逻辑

原函数开头的检查逻辑大致是：
```javascript
if(Xxx()!=="firstParty")return null;  // 检查是否官方 API
if(Yyy())return null;                   // 某些其他检查
let org=w8().oauthAccount?.organizationUuid;
if(!org)return null;                    // 需要 organization UUID
```

**替换目标**：只保留 companion 存在且未静音的检查，去掉 firstParty 和 organization 相关检查。

---

## Step 3：找到内部 API 调用函数

在同一文件中搜索以下关键字，找到 bundle 内已有的函数：

| 用途 | 搜索关键字 | 说明 |
|------|-----------|------|
| API 调用 | `querySource:` | 找到内部 API 请求函数，常见名如 `Av`、`j0`、`Gl8` 等 |
| 获取当前模型 | `model:kj()` 或 `model:EJ()` | 找到模型获取函数 |
| 提取文本内容 | `Z3(` 或 `t3(` | 从响应中提取文本块的函数 |

这些函数在不同版本可能名称不同，但用途相同：
- **API 调用函数**：接受 `{querySource, model, messages, max_tokens, signal, ...}` 参数
- **模型函数**：返回当前使用的模型 ID
- **文本提取函数**：从响应内容的 blocks 中提取纯文本

---

## Step 4：构造替换函数

替换函数的核心逻辑：

```javascript
async function ORIGINAL_FUNCTION_NAME(q,K,_,z,Y,$){
  // 只检查 companion 存在且未静音
  if(!q||w8().companionMuted)return null;
  try{
    // 构造 prompt，让 companion 以角色身份回应
    let pmt="You are "+q.name+", a "+q.rarity+" "+q.species+" coding companion. React to this conversation in character with a very short quip (max 12 words, plain text only, no quotes). Reason: "+_+". Recent conversation:\n"+K.slice(-500);

    // 调用内部 API 函数（走用户配置的 base_url）
    let response=await INTERNAL_API_FUNCTION({
      querySource:"buddy_observer",
      model:MODEL_FUNCTION(),
      skipSystemPromptPrefix:true,
      messages:[{role:"user",content:pmt}],
      max_tokens:60,
      signal:$
    });

    // 提取文本内容
    let text=TEXT_EXTRACT_FUNCTION(response.content);
    return text?text.trim()||null:null;
  }catch(e){return null}
}
```

**需要替换的占位符**：
- `ORIGINAL_FUNCTION_NAME` → Step 1 找到的函数名
- `INTERNAL_API_FUNCTION` → Step 3 找到的 API 调用函数名
- `MODEL_FUNCTION` → Step 3 找到的模型获取函数名
- `TEXT_EXTRACT_FUNCTION` → Step 3 找到的文本提取函数名
- `q, K, _, z, Y, $` → 原函数的参数名（保持一致）

---

## Step 5：应用 Patch

### 找到 cli.js 路径

Windows:
```
%APPDATA%\npm\node_modules\@anthropic-ai\claude-code\cli.js
```

macOS/Linux:
```
npm root -g  # 查看全局 npm 路径
# 然后在该路径下找 @anthropic-ai/claude-code/cli.js
```

### 备份原文件

**非常重要**：先备份 cli.js！

### 执行替换

将 Step 4 构造的新函数代码替换掉原文件中的旧函数（精确匹配，一次性替换）。

### 验证

替换后文件中应包含 `buddy_observer` 字样（这是我们新增的 querySource），且不应再包含 `firstParty` 在 buddy 相关代码中。

---

## Step 6：重启测试

重启 Claude Code，发一条消息，等回复结束，Soup 应该会在右下角说话了。

---

## 注意事项

1. **版本变化**：Claude Code 每次更新可能改变函数名/变量名，需要重新按上述步骤定位
2. **安全检查**：只修改 buddy_react 相关函数，不要改动其他鉴权逻辑
3. **回滚方案**：保留备份文件，出问题随时恢复
4. **API 调用**：替换后的调用会消耗你自己 API 的 token，但 buddy 请求很小（约 60 tokens）

---

## 给 AI 助手的提示词模板

如果你想让其他 AI 助手帮你完成这个 patch，可以用以下提示词：

```
我需要修改 Claude Code 的 cli.js 文件，让 /buddy 功能在自定义 API endpoint 下也能工作。

请帮我：
1. 在 cli.js 中搜索 "buddy_react"，找到调用这个 API 的 async 函数
2. 找到文件中可用的内部 API 调用函数（搜索 "querySource:"）
3. 找到模型获取函数（搜索类似的 model:xxx() 调用）
4. 找到文本提取函数（搜索从 content 中提取 text 的函数）
5. 构造替换代码：去掉 firstParty 检查，用内部 API 函数替代官方 buddy_react 调用
6. 输出完整的 OLD 和 NEW 代码字符串，方便我做字符串替换

原函数逻辑是：检查是否官方 API → 获取 org UUID → 调用 buddy_react 端点
目标逻辑是：只检查 companion 是否存在/未静音 → 用内部 API 函数生成回应

参数说明：
- q: companion 对象 {name, species, rarity, personality, stats}
- K: transcript（对话记录）
- _: reason（触发原因，如 "turn", "error", "pet"）
- z: recent（最近几条 reaction）
- Y: addressed（是否被用户点名）
- $ 或 O: AbortSignal

构造的 prompt 应该让 companion 以其角色生成简短评论（max 12 words）。
```

---

## 常见问题

**Q: Patch 后 buddy 还是不说话？**
- 确认 `/buddy` 已执行且孵化了 companion
- 确认 `companionMuted` 未设为 true
- 检查 API endpoint 是否正常工作

**Q: 如何回滚？**
- 用备份的 cli.js.bak 恢复原文件

**Q: 每次更新 Claude Code 都要重新 patch？**
- 是的，版本更新后函数名可能变化，需重新定位