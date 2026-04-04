/**
 * buddy-talk unpatch
 * 回滚 patch，恢复 cli.js 原始状态
 *
 * 用法:
 *   node unpatch.cjs              # 自动检测路径并回滚
 *   node unpatch.cjs <cli.js路径>  # 手动指定路径
 */

'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execSync } = require('child_process');

function findCliJs() {
  if (process.argv[2]) return process.argv[2];
  const candidates = [];
  if (process.platform === 'win32') {
    const appdata = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
    candidates.push(path.join(appdata, 'npm', 'node_modules', '@anthropic-ai', 'claude-code', 'cli.js'));
  }
  try {
    const prefix = execSync('npm root -g', { encoding: 'utf-8' }).trim();
    candidates.push(path.join(prefix, '@anthropic-ai', 'claude-code', 'cli.js'));
  } catch { /* ignore */ }
  for (const c of candidates) {
    try { fs.accessSync(path.resolve(c)); return path.resolve(c); } catch { /* try next */ }
  }
  return null;
}

const cliPath = findCliJs();
if (!cliPath) {
  console.error('\n[错误] 找不到 cli.js，请手动指定路径：');
  console.error('  node unpatch.cjs "C:\\path\\to\\cli.js"\n');
  process.exit(1);
}

const bakPath = cliPath + '.bak';
if (!fs.existsSync(bakPath)) {
  console.error(`\n[错误] 找不到备份文件: ${bakPath}`);
  console.error('如果从未打过 patch，无需回滚。\n');
  process.exit(1);
}

fs.copyFileSync(bakPath, cliPath);
console.log(`\n[buddy-talk] 已恢复原始 cli.js（从 ${bakPath}）\n`);
