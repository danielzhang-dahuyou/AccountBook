#!/usr/bin/env node
/**
 * 本地部署 dist/ 到 gh-pages 分支（GitHub Pages 从分支托管，完全不经过 Actions）。
 * 用法：npm run deploy   （= npm run build && node scripts/deploy-pages.mjs）
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');

function run(cmd, args, cwd) {
  const r = spawnSync(cmd, args, { cwd, stdio: 'inherit' });
  if (r.error || r.status !== 0) {
    throw new Error(`${cmd} ${args.join(' ')} failed (${r.status ?? r.error?.message})`);
  }
}

function out(cmd, args) {
  const r = spawnSync(cmd, args, { cwd: root, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(' ')} failed`);
  return r.stdout.trim();
}

if (!fs.existsSync(path.join(dist, 'index.html'))) {
  throw new Error('缺少 dist/index.html，请先执行 npm run build');
}

const remote = out('git', ['remote', 'get-url', 'origin']);
const name = out('git', ['config', 'user.name']) || 'AccountBook Deploy';
const email = out('git', ['config', 'user.email']) || 'deploy@localhost';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'accountbook-pages-'));

try {
  fs.cpSync(dist, tmp, { recursive: true });
  run('git', ['init', '-q', '-b', 'gh-pages'], tmp);
  run('git', ['add', '-A'], tmp);
  run('git', ['-c', `user.name=${name}`, '-c', `user.email=${email}`, 'commit', '-q', '-m', `deploy: publish built PWA ${new Date().toISOString().slice(0, 16)}`], tmp);
  run('git', ['push', '-q', '-f', remote, 'HEAD:gh-pages'], tmp);
  console.log('已发布到 gh-pages 分支：https://danielzhang-dahuyou.github.io/AccountBook/');
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
