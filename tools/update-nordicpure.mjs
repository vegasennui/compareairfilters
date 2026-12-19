// Daily job for the owner's computer: refresh Nordic Pure's prices and push them,
// which makes GitHub rebuild the site. GitHub's own servers can't read this store.
// If the store turns this computer away as well, the job stops there and keeps the
// old prices; it doesn't retry or disguise itself.
//
//   node tools/update-nordicpure.mjs      (log: reports/nordicpure-update.log)
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const LOG = 'reports/nordicpure-update.log';
const FILES = ['data/imports/nordicpure.csv', 'data/offers/nordicpure.json'];
mkdirSync('reports', { recursive: true });

function log(line) {
  const old = existsSync(LOG) ? readFileSync(LOG, 'utf8').split('\n').filter(Boolean) : [];
  writeFileSync(LOG, [...old.slice(-199), `${new Date().toLocaleString('sv')}  ${line}`].join('\n') + '\n');
  console.log(line);
}

// Never stop to ask for a password: nobody may be there to answer.
const env = { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' };
function run(cmd, args, { ok = [0] } = {}) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', env, windowsHide: true, timeout: 20 * 60 * 1000 });
  // Warnings go to stderr, so a success reports stdout and a failure reports stderr.
  const tail = (t) => (t ?? '').trim().split('\n').at(-1);
  const last = r.status === 0 ? tail(r.stdout) : tail(r.stderr) || tail(r.stdout);
  if (r.error || !ok.includes(r.status)) throw new Error(`${cmd} ${args.slice(0, 2).join(' ')}: ${r.error?.message ?? last}`);
  return { status: r.status, last };
}
const git = (...args) => run('git', args);
const pull = () => git('pull', '-q', '--rebase', '--autostash', '-X', 'theirs', 'origin', 'main');

try {
  pull();
  log(run(process.execPath, ['src/collectors/nordicpure.js']).last);
  run(process.execPath, ['src/import.js', 'data/imports/nordicpure.csv', '--source', 'nordicpure']);
  git('add', ...FILES);
  if (run('git', ['diff', '--cached', '--quiet'], { ok: [0, 1] }).status === 0) {
    log('Nothing new to publish.');
  } else {
    // The message starts with "Refresh" so the deploy skips its code-change announcement.
    git('-c', 'user.name=price-bot', '-c', 'user.email=price-bot@users.noreply.github.com',
      'commit', '-q', '-m', `Refresh Nordic Pure prices ${new Date().toISOString().slice(0, 10)}`, '--', ...FILES);
    for (let i = 1; ; i++) {
      try { pull(); git('push', '-q', 'origin', 'HEAD:main'); break; } catch (e) { if (i === 3) throw e; }
    }
    log('Published.');
  }
} catch (e) {
  log(`FAILED: ${e.message}`);
  spawnSync('git', ['rebase', '--abort'], { windowsHide: true });
  process.exitCode = 1;
}
