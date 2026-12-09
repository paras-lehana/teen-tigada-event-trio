/**
 * Calendar days in words, for dates that arrive as YYYY-MM-DD.
 *
 * Responsibility: "Wed, 30 Dec 2026" for the event day and "Mon, 7 Dec" for a due date, in Indian
 * English, whatever the reader's time zone; and, passed on from core, the whole days between two
 * dates. Boundary: the date is read as UTC midnight and formatted in UTC, so a phone in another
 * zone never shifts it; reading the date and the day arithmetic stay in core's dates.ts.
 */
import { utcMidnight } from '../../core/dates.js';

export { daysBetween } from '../../core/dates.js';

const WITH_YEAR = new Intl.DateTimeFormat('en-IN', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

const WITHOUT_YEAR = new Intl.DateTimeFormat('en-IN', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});

/**
 * A date in words; `withYear` false drops the year (for due dates inside one plan).
 * @example
 * formatDay('2026-12-30'); // 'Wed, 30 Dec 2026'
 * formatDay('2026-12-07', false); // 'Mon, 7 Dec'
 */
export function formatDay(isoDate: string, withYear = true): string {
  return (withYear ? WITH_YEAR : WITHOUT_YEAR).format(utcMidnight(isoDate));
}
