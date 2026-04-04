# Buddy Talk Patch 提示词

直接复制以下内容给 AI 助手：

---

## 提示词（复制这段给 AI）

```
我要修改 Claude Code 的 cli.js，让 Soup 伴侣（/buddy）能在自定义 API endpoint 下说话。

## 背景
原代码检查 "firstParty"（是否官方 API），非官方直接返回 null。需要绕过这个检查，用内部 API 函数替代。

## 请按以下步骤操作

### 1. 定位目标函数
在 cli.js 搜索 `buddy_react`，找到包含它的 async 函数。
特征：开头有 `if(Xxx()!=="firstParty")return null`，调用 buddy_react 端点。

### 2. 找可用的内部函数
在同一文件搜索：
- `querySource:` → 找内部 API 调用函数名（如 Av, j0, Gl8 等）
- `model:xxx()` → 找模型获取函数名（如 kj, EJ 等）
- 从 response.content 提取 text 的函数 → 找文本提取函数名（如 Z3, t3 等）

### 3. 输出替换方案
给我两个字符串：

OLD = '原函数完整代码（精确复制）'

NEW = '替换函数，格式如下：
async function 原函数名(q,K,_,z,Y,$){
  if(!q||w8().companionMuted)return null;
  try{
    let pmt="You are "+q.name+", a "+q.rarity+" "+q.species+" coding companion. React in character with a very short quip (max 12 words, plain text only). Reason: "+_+". Recent:\n"+K.slice(-500);
    let r=await 内部API函数({querySource:"buddy_observer",model:模型函数(),skipSystemPromptPrefix:true,messages:[{role:"user",content:pmt}],max_tokens:60,signal:$});
    let t=文本提取函数(r.content);
    return t?t.trim()||null:null;
  }catch(e){return null}
}'

注意：
- 保持原函数的参数名（q,K,_,z,Y,$ 或 q,K,_,z,Y,O）
- 用你找到的实际函数名替换占位符
- w8() 是获取 app state 的函数，保持不变

### 4. 告诉我 cli.js 路径
Windows 通常在: %APPDATA%\npm\node_modules\@anthropic-ai\claude-code\cli.js
```

---

## 一句话版本（简化版）

```
在 Claude Code 的 cli.js 中搜索 buddy_react，找到那个 async 函数。把里面检查 firstParty 和 organization UUID 的逻辑删掉，改用文件里已有的内部 API 函数（搜索 querySource: 找到）来生成回应。帮我输出 OLD 和 NEW 的完整代码字符串。
```