/**
 * Calendar days in words, for dates that arrive as YYYY-MM-DD.
 *
 * Responsibility: "Wed, 30 Dec 2026" for the event day and "Mon, 7 Dec" for a due date this year
 * (with the year when it falls in another), in Indian English, whatever the reader's time zone; and, passed on from core, the whole days between two
 * dates. Boundary: the date is read as UTC midnight and formatted in UTC, so a phone in another
 * zone never shifts it; reading the date and the day arithmetic stay in core's dates.ts.
 */
import { utcMidnight } from '../../core/dates.js';

export { daysBetween } from '../../core/dates.js';

/** The parts of a date in Indian English; joined by hand, so every browser shows one shape. */
const PARTS = new Intl.DateTimeFormat('en-IN', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

/** The calendar year of a YYYY-MM-DD date. */
const YEAR_CHARS = 4;

/**
 * A date in words; `withYear` false drops the year (for due dates inside one plan). The parts are
 * joined here because engines disagree on en-IN's punctuation ("30 Dec, 2026" in some browsers).
 * @example
 * formatDay('2026-12-30'); // 'Wed, 30 Dec 2026'
 * formatDay('2026-12-07', false); // 'Mon, 7 Dec'
 */
export function formatDay(isoDate: string, withYear = true): string {
  const part = new Map(
    PARTS.formatToParts(utcMidnight(isoDate)).map(({ type, value }) => [type, value]),
  );
  const day = `${part.get('weekday') ?? ''}, ${part.get('day') ?? ''} ${part.get('month') ?? ''}`;
  return withYear ? `${day} ${part.get('year') ?? ''}` : day;
}

/**
 * A due date: without the year when it falls in this year, with it otherwise, so a task due next
 * December never reads as last week.
 * @example
 * formatDueDay('2027-12-02', '2026-12-09'); // 'Thu, 2 Dec 2027'
 */
export function formatDueDay(isoDate: string, today: string): string {
  return formatDay(isoDate, isoDate.slice(0, YEAR_CHARS) !== today.slice(0, YEAR_CHARS));
}
