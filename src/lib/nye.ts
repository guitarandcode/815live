// The New Year's Eve guide: what the page (/new-years-eve), its home page link,
// the sitemap and the social posts (scripts/social/nye.mjs) share.
import type { GroupDef } from './night.ts';
import { nightOf } from './shows.ts';
import { addDays, chicagoDate, chicagoHour } from './time.ts';

/** The night this guide covers. Next year: change the date. */
export const NYE = '2026-12-31';
export const NYE_PATH = '/new-years-eve';

/** Guide order: live music first, then DJs and parties, comedy, karaoke, the rest. */
export const NYE_GROUPS: GroupDef[] = [
  { id: 'live', label: 'Live music', categories: ['live-music'] },
  { id: 'dj', label: 'DJs & parties', categories: ['dj'] },
  { id: 'comedy', label: 'Comedy', categories: ['comedy'] },
  { id: 'karaoke', label: 'Karaoke', categories: ['karaoke'] },
  { id: 'other', label: 'Other', categories: ['open-mic', 'trivia', 'bingo', 'other'] },
];

interface Listed {
  date: string;
  startTime: string;
  recurring?: string;
  placeholder?: boolean;
}

/**
 * New Year's Eve listings (the night runs to 4 AM), dated ones only. A weekly
 * night is never assumed to be on: once the venue confirms, it gets its own
 * Dec 31 listing.
 */
export const onNye = <T extends Listed>(shows: T[]): T[] =>
  shows.filter((s) => nightOf(s) === NYE && !s.recurring && !s.placeholder);

/** The Chicago night it is at `now`: until 4 AM it's still the date before. */
export const chicagoNight = (now: Date): string =>
  chicagoHour(now) < 4 ? addDays(chicagoDate(now), -1) : chicagoDate(now);

/** True from 4 AM Chicago on January 1. */
export const nyePassed = (now: Date): boolean => chicagoNight(now) > NYE;
