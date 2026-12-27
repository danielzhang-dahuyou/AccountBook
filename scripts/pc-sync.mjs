import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const NORMALIZE_SCRIPT = path.join(SCRIPT_DIR, 'normalize.mjs');

function git(...args) {
  const result = spawnSync('git', args, { stdio: 'inherit', shell: process.platform === 'win32' });
  if (result.status !== 0) {
    console.error(`\ngit ${args.join(' ')} 失败，已中止（不会覆盖任何数据）`);
    process.exit(result.status ?? 1);
  }
}

console.log('1/4 拉取手机推送的账本…');
git('pull', '--rebase');

if (!process.argv.includes('--no-normalize')) {
  console.log('2/4 规范化与清理过期删除标记…');
  const result = spawnSync(process.execPath, [NORMALIZE_SCRIPT, '--write'], {
    stdio: 'inherit',
  });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

console.log('3/4 提交变更…');
git('add', 'data/');
const status = spawnSync('git', ['diff', '--cached', '--quiet'], { shell: process.platform === 'win32' });
if (status.status === 0) {
  console.log('没有需要提交的变更');
  process.exit(0);
}
const message = `chore: normalize ledger ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`;
git('commit', '-m', message);

console.log('4/4 推送回 GitHub…');
git('push');
console.log('完成。手机下次同步时会自动拉取合并。');
