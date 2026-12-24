// A source that answers 403 or sends a bot-check page warns for a week, then fails the run.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SourceBlocked, emptySourceError, fetchResponse, isShortBlock, type Fetched } from '../scripts/ingest/lib/http.ts';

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

test('blocked source: a bot-check page sent as HTTP 200 counts as a block, other empty sources do not', () => {
  const r = (contentType: string, text: string): Fetched =>
    ({ url: 'https://blocked.test/feed', status: 200, contentType, bytes: Buffer.byteLength(text), text });
  // Start of the page mendelssohnpac.org sent instead of its iCal feed on 2026-12-24.
  const botCheck = `<!DOCTYPE html> <html lang="en"> <head> <meta charset="utf8">
    <script nonce="x"> (function(){ setTimeout(function(){ window.location.reload(); }, 5000); }()) </script>
    <link rel="icon" href="data:,"> </head> <body></body> </html>`;
  const e = emptySourceError('feed had no events', r('text/html', botCheck));
  assert.ok(e instanceof SourceBlocked);
  assert.match(e.message, /^feed had no events; refusing to treat every listing as removed \(/);
  assert.equal(isShortBlock(e, '2026-12-23', '2026-12-24'), true);
  assert.equal(isShortBlock(e, '2026-12-23', '2026-12-31'), false);

  const others = [
    r('text/calendar', 'BEGIN:VCALENDAR\nEND:VCALENDAR'),
    r('text/html', '<html><body><h1>Briefly unavailable</h1></body></html>'),
    r('text/html', '<html><script>setTimeout(showBanner, 5000);</script></html>'),
    r('text/calendar', botCheck),
  ];
  for (const o of others) assert.ok(!(emptySourceError('feed had no events', o) instanceof SourceBlocked), o.text);
});
