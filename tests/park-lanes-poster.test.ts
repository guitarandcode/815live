import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findBandListingsUrl, posterMonth } from '../scripts/sources/park-lanes-poster.ts';

const DEC = 'https://parklanesbowl.com/wp-content/uploads/2026/12/December_Live_Music_11x17_Full_Bleed_UPDATED.pdf';

test('park-lanes-poster: finds the Band Listings link (markup as of 2026-12-13)', () => {
  const html = `<li><a href="/splitters-bar-grill/">Splitters Bar &amp; Grill</a></li>
    <li><a target="_blank" href="${DEC}" class=" colch ">Band Listings</a></li>`;
  assert.equal(findBandListingsUrl(html), DEC);
});

test('park-lanes-poster: relative href, nested tags, no link', () => {
  assert.equal(findBandListingsUrl('<a href="/x.pdf"><span>Band&nbsp;Listing</span></a>'), 'https://parklanesbowl.com/x.pdf');
  assert.equal(findBandListingsUrl('<a href="/bands">Bands</a>'), null);
});

test('park-lanes-poster: month from file name, year from upload folder', () => {
  assert.equal(posterMonth(DEC), '2026-12');
  assert.equal(posterMonth('https://parklanesbowl.com/wp-content/uploads/2026/12/January_Live_Music.pdf'), '2027-01');
  assert.equal(posterMonth('https://parklanesbowl.com/wp-content/uploads/2027/01/January_Live_Music.pdf'), '2027-01');
  assert.equal(posterMonth('https://parklanesbowl.com/wp-content/uploads/2027/02/Live_Music.pdf'), '2027-02');
});
