/**
 * buddy-talk patch
 * 让 Claude Code 的 Soup 伴侣在非官方 API（自定义 base_url）下也能说话
 *
 * 用法:
 *   node patch.cjs              # 自动检测路径并打 patch
 *   node patch.cjs <cli.js路径>  # 手动指定路径
 *
 * 回滚:
 *   node unpatch.cjs
 */

'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execSync } = require('child_process');

// ── 1. 找 cli.js ─────────────────────────────────────────────────────────────

function findCliJs() {
  // 优先用命令行参数
  if (process.argv[2]) return process.argv[2];

  // 尝试从 npm 全局路径推断
  const candidates = [];

  if (process.platform === 'win32') {
    const appdata = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
    candidates.push(path.join(appdata, 'npm', 'node_modules', '@anthropic-ai', 'claude-code', 'cli.js'));
  }

  // macOS / Linux
  const prefix = (() => {
    try { return execSync('npm root -g', { encoding: 'utf-8' }).trim(); } catch { return null; }
  })();
  if (prefix) candidates.push(path.join(prefix, '@anthropic-ai', 'claude-code', 'cli.js'));

  // 从 PATH 里找 claude 可执行文件
  const whichCmd = process.platform === 'win32' ? 'where claude' : 'which claude';
  try {
    const claudeBin = execSync(whichCmd, { encoding: 'utf-8' }).trim().split('\n')[0];
    // claude -> .../bin/claude, cli.js 在旁边或上一级
    const dir = path.dirname(claudeBin);
    candidates.push(path.join(dir, 'cli.js'));
    candidates.push(path.join(dir, '..', 'node_modules', '@anthropic-ai', 'claude-code', 'cli.js'));
    // npm shim 通常指向 node_modules/.bin -> 真正包在 node_modules/@anthropic-ai/claude-code
    const realBin = (() => { try { return fs.realpathSync(claudeBin); } catch { return claudeBin; } })();
    candidates.push(path.join(path.dirname(realBin), 'cli.js'));
  } catch { /* ignore */ }

  for (const c of candidates) {
    try {
      const resolved = path.resolve(c);
      fs.accessSync(resolved, fs.constants.R_OK | fs.constants.W_OK);
      return resolved;
    } catch { /* try next */ }
  }
  return null;
}

// ── 2. Patch 定义 ─────────────────────────────────────────────────────────────

// 原函数：调用 Anthropic 官方 buddy_react 端点，检查 firstParty
// 版本 2.1.92: 函数名 Dc8 → wl8, Dq() → Jq(), XY() → wY()
const OLD = 'async function wl8(q,K,_,z,Y,O){if(Jq()!=="firstParty")return null;if(wY())return null;let A=w8().oauthAccount?.organizationUuid;if(!A)return null;try{await jY();let $=s7()?.accessToken;if(!$)return null;let w=`${p7().BASE_API_URL}/api/organizations/${A}/claude_code/buddy_react`;return(await w1.post(w,{name:q.name.slice(0,32),personality:q.personality.slice(0,200),species:q.species,rarity:q.rarity,stats:q.stats,transcript:K.slice(0,5000),reason:_,recent:z.map((H)=>H.slice(0,200)),addressed:Y},{headers:{Authorization:`Bearer ${$}`,"anthropic-beta":fJ,"User-Agent":wO()},timeout:1e4,signal:O})).data.reaction?.trim()||null}catch($){return N(`[buddy] api failed: ${$}`,{level:"debug"}),null}}';

// 替换函数：直接调用 bundle 内已有的 j0（走用户配置的 base_url 和 key）
// 版本 2.1.92: Av → j0, kj() → EJ(), Z3 → t3
const NEW = 'async function wl8(q,K,_,z,Y,O){if(!q||w8().companionMuted)return null;try{let pmt="You are "+q.name+", a "+q.rarity+" "+q.species+" coding companion. React to this conversation in character with a very short quip (max 12 words, plain text only, no quotes). Reason: "+_+". Recent conversation:\\n"+K.slice(-500);let A=await j0({querySource:"buddy_observer",model:EJ(),skipSystemPromptPrefix:!0,messages:[{role:"user",content:pmt}],max_tokens:60,signal:O});let $=t3(A.content);return $?$.trim()||null:null}catch($){return null}}';

// ── 3. 主流程 ─────────────────────────────────────────────────────────────────

const cliPath = findCliJs();
if (!cliPath) {
  console.error('\n[错误] 找不到 cli.js，请手动指定路径：');
  console.error('  node patch.cjs "C:\\path\\to\\cli.js"\n');
  process.exit(1);
}
console.log(`\n[buddy-talk] 目标文件: ${cliPath}`);

const content = fs.readFileSync(cliPath, 'utf-8');

// 检查是否已 patch
if (content.includes('buddy_observer')) {
  console.log('[buddy-talk] 已经打过 patch 了，无需重复操作。\n');
  process.exit(0);
}

// 检查原始函数是否存在（版本匹配）
if (!content.includes(OLD)) {
  console.error('\n[错误] 未找到目标函数。可能是 Claude Code 版本不同，patch 不适用。');
  console.error('当前版本:');
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(path.dirname(cliPath), 'package.json'), 'utf-8'));
    console.error('  claude-code@' + pkg.version);
  } catch { console.error('  (无法读取版本)'); }
  process.exit(1);
}

// 备份
const bakPath = cliPath + '.bak';
fs.writeFileSync(bakPath, content);
console.log(`[buddy-talk] 备份: ${bakPath}`);

// 写入 patch
fs.writeFileSync(cliPath, content.replace(OLD, NEW));
console.log('[buddy-talk] Patch 成功！\n');
console.log('重启 Claude Code，发一条消息等回复结束，Soup 就会开始说话了。');
console.log('回滚请运行: node unpatch.cjs\n');
