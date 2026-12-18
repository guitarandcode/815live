// A source that answers 403 warns for a week, then fails the run.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SourceBlocked, fetchResponse, isShortBlock } from '../scripts/ingest/lib/http.ts';

test('blocked source: a 403 warns up to 7 days after the last clean read, then fails', () => {
  const e = new SourceBlocked('HTTP 403');
  assert.equal(isShortBlock(e, '2026-12-17', '2026-12-18'), true);
  assert.equal(isShortBlock(e, '2026-12-17', '2026-12-24'), true);
  assert.equal(isShortBlock(e, '2026-12-17', '2026-12-25'), false);
  assert.equal(isShortBlock(e, undefined, '2026-12-18'), false);
});

test('blocked source: any other error still fails', () => {
  assert.equal(isShortBlock(new Error('HTTP 500'), '2026-12-17', '2026-12-18'), false);
});

test('blocked source: fetchResponse throws SourceBlocked on 403 only', async (t) => {
  let status = 403;
  t.mock.method(globalThis, 'fetch', async (url: string) =>
    String(url).endsWith('/robots.txt') ? new Response('', { status: 404 }) : new Response('', { status }));
  await assert.rejects(fetchResponse('https://blocked.test/feed'), SourceBlocked);
  status = 500;
  await assert.rejects(fetchResponse('https://blocked.test/feed'), (e) => !(e instanceof SourceBlocked));
});
