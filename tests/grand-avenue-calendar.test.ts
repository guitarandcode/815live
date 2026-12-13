import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calendarImage, galleryImages, CALENDAR_WIDGET } from '../scripts/sources/grand-avenue-calendar.ts';

// Trimmed from the homepage as of 2026-12-13.
const HTML = `<img src="gallery_gen/a9448a0b393ec6b4a121ea1a98cf4814_554x612_234x236_1024x1024_crop.jpg?ts=1796179052">
<div id="a188dd9963fc19f56fb4f4c52b9fb568" class="wb_element wb-layout-element" data-plugin="LayoutElement"><div class="wb_content wb-layout-vertical"><div id="${CALENDAR_WIDGET}" class="wb_element wb_element_picture" data-plugin="Picture" title=""><div class="wb_picture_wrap"><div class="wb-picture-wrapper"><img loading="lazy" alt="" src="gallery_gen/61f91a7f031a563fd8a4b9cd6a74ec04_fit.jpg?ts=1796179052"></div></div></div></div></div>
<img loading="lazy" alt="" src="gallery_gen/1f8004f8e251077e0de853ab25c225a8_1602x1052_fit.jpg?ts=1796179052">`;
const CAL = 'https://www.grandavenuebeloit.com/gallery_gen/61f91a7f031a563fd8a4b9cd6a74ec04_fit.jpg';

test('grand-avenue-calendar: finds the calendar widget image, cache-buster dropped', () => {
  assert.equal(calendarImage(HTML), CAL);
});

test('grand-avenue-calendar: widget gone means null; gallery list skips crop thumbnails', () => {
  assert.equal(calendarImage(HTML.replace(CALENDAR_WIDGET, 'other')), null);
  assert.deepEqual(galleryImages(HTML), [CAL, 'https://www.grandavenuebeloit.com/gallery_gen/1f8004f8e251077e0de853ab25c225a8_1602x1052_fit.jpg']);
});
