// scripts/ingest/push.sh: the bot's push when the timer run pushed first.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const SCRIPT = resolve('scripts/ingest/push.sh');
const CHECKED = 'data/ingest/checked.json';
const OLD = { mendelssohn: '2026-12-17', rpl: '2026-12-17', inscape: '2026-12-17', fozzys: '2026-12-17', salt: '2026-12-17' };
const NEW = '2026-12-18';

/** Two clones of one repo: `server` has already pushed, `bot` has an unpushed commit. */
function race(serverFiles: Record<string, string>, botFiles: Record<string, string>) {
  const root = mkdtempSync(join(tmpdir(), 'push-'));
  const git = (dir: string, ...args: string[]) =>
    execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: join(root, dir), encoding: 'utf8', stdio: 'pipe' });
  const commit = (dir: string, files: Record<string, string>) => {
    for (const [f, text] of Object.entries(files)) {
      mkdirSync(join(root, dir, f, '..'), { recursive: true });
      writeFileSync(join(root, dir, f), text);
    }
    git(dir, 'add', '.');
    git(dir, 'commit', '-qm', dir);
  };
  git('.', 'init', '-q', '--bare', '-b', 'main', 'origin.git');
  git('.', 'clone', '-q', 'origin.git', 'server');
  commit('server', { [CHECKED]: json(OLD), 'data/a.json': '1\n' });
  git('server', 'push', '-q', 'origin', 'HEAD:main');
  git('.', 'clone', '-q', 'origin.git', 'bot');
  commit('server', serverFiles);
  git('server', 'push', '-q', 'origin', 'HEAD:main');
  commit('bot', botFiles);
  const env = { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t' };
  const r = spawnSync('bash', [SCRIPT], { cwd: join(root, 'bot'), env, encoding: 'utf8' });
  const show = (f: string) => git('origin.git', 'show', `main:${f}`);
  return { status: r.status, out: r.stdout + r.stderr, show, done: () => rmSync(root, { recursive: true, force: true }) };
}
const json = (o: object) => JSON.stringify(o, null, 2) + '\n';

test('ingest push: timer run pushed first, checked.json keeps the later date per adapter', () => {
  const r = race(
    { [CHECKED]: json({ ...OLD, fozzys: NEW }) },
    { [CHECKED]: json({ ...OLD, mendelssohn: NEW, inscape: NEW, salt: NEW }), 'data/new-show.json': '{}\n' },
  );
  assert.equal(r.status, 0, r.out);
  assert.deepEqual(JSON.parse(r.show(CHECKED)), { mendelssohn: NEW, rpl: '2026-12-17', inscape: NEW, fozzys: NEW, salt: NEW });
  assert.equal(r.show('data/new-show.json'), '{}\n');
  r.done();
});

test('ingest push: a conflict in any other file fails and publishes nothing', () => {
  const r = race({ 'data/a.json': '2\n' }, { 'data/a.json': '3\n' });
  assert.equal(r.status, 1, r.out);
  assert.equal(r.show('data/a.json'), '2\n');
  r.done();
});
