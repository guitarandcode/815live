// Audits the weekly rules in data/recurring. Read-only.
//
//   npm run recurring
//   npm run recurring -- --max-age 21
//
// Flags a rule when:
// - its `checked` date is more than --max-age days old (default 30) or missing;
// - it has a `months` list missing this month or next month (a seasonal or
//   month-by-month schedule that has run out, or is about to).
// One line per rule, sorted by venue then weekday: venue, weekday, time,
// title, last checked, why it's flagged, source, and the data file.
import { WEEKDAYS } from '../src/lib/shows.ts';
import { chicagoDate, formatShortDay, formatTime } from '../src/lib/time.ts';
import { DATA_DIR, DATE, daysBetween, intFlag, loadData } from './lib/listings.mjs';

const USAGE = 'npm run recurring -- [--max-age M]';
const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const cap = (s) => s[0].toUpperCase() + s.slice(1);

export function auditRecurring({ dataDir = DATA_DIR, data = loadData(dataDir), today, maxAge = 30 }) {
  if (!DATE.test(today)) throw new Error(`Bad today: ${today}`);
  const month = Number(today.slice(5, 7));
  const nextMonth = (month % 12) + 1;
  return Object.entries(data.recurring)
    .map(([id, r]) => {
      const age = r.checked ? daysBetween(r.checked, today) : null;
      const reasons = [];
      if (age === null) reasons.push('never checked');
      else if (age > maxAge) reasons.push(`checked ${age} days ago`);
      if (r.months?.length) {
        const list = r.months.map((m) => MONTH[m - 1]).join(', ');
        const hasNow = r.months.includes(month);
        const hasNext = r.months.includes(nextMonth);
        if (!hasNow && !hasNext) reasons.push(`months ${list}: not running ${MONTH[month - 1]} or ${MONTH[nextMonth - 1]}`);
        else if (!hasNow) reasons.push(`months ${list}: not running ${MONTH[month - 1]}`);
        else if (!hasNext) reasons.push(`months ${list}: nothing for ${MONTH[nextMonth - 1]} yet`);
      }
      return {
        id: `recurring/${id}`,
        venueName: data.venues[r.venue]?.name ?? r.venue,
        weekday: r.weekday,
        startTime: r.startTime,
        title: r.title ?? '(no title)',
        checked: r.checked ?? null,
        reasons,
        where: [r.source?.url, r.source?.file].filter(Boolean),
      };
    })
    .filter((r) => r.reasons.length)
    .sort(
      (a, b) =>
        a.venueName.localeCompare(b.venueName) ||
        WEEKDAYS.indexOf(a.weekday) - WEEKDAYS.indexOf(b.weekday) ||
        a.startTime.localeCompare(b.startTime),
    );
}

export function formatRecurring(items, { maxAge }) {
  const header = `Weekly rules checked over ${maxAge} days ago, or with months running out:`;
  if (!items.length) return [header, 'All weekly rules are current'];
  const lines = items.map((r) => {
    const checked = r.checked ? `checked ${formatShortDay(r.checked)}` : 'never checked';
    const where = r.where.length ? r.where.join(' · ') : '(no source)';
    return `- ${r.venueName} | ${cap(r.weekday)}s ${formatTime(r.startTime)} | ${r.title} | ${checked} | ${r.reasons.join('; ')} | ${where} | ${r.id}`;
  });
  return [header, ...lines, `${items.length} weekly rule${items.length === 1 ? '' : 's'} to re-check.`];
}

export const recurringOptions = (argv) => ({ today: chicagoDate(), maxAge: intFlag(argv, '--max-age', 30, USAGE) });

if (import.meta.main) {
  const opts = recurringOptions(process.argv);
  for (const line of formatRecurring(auditRecurring(opts), opts)) console.log(line);
}
