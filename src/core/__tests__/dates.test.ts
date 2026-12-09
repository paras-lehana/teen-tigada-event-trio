/**
 * Tests for dates.ts: calendar and clock arithmetic and zoned clock reads without a clock.
 *
 * Responsibility: date arithmetic across month, year and leap-day ends, whole days between two
 * dates, a date's UTC midnight and month, the past-date rule, two-digit padding, clock arithmetic that round-trips and wraps past
 * midnight, whole hours in 12-hour words, and the date and clock an instant shows in India and
 * elsewhere. Instants are pinned with Date.UTC, never read from a clock. Boundary: pure.
 */
import { describe, expect, it } from 'vitest';
import {
  INDIA_TIME_ZONE,
  MINUTES_PER_DAY,
  PAST_DATE_MESSAGE,
  addDaysIso,
  clockOf,
  daysBetween,
  isPastDate,
  localDate,
  minutesOfDay,
  monthOf,
  twelveHourClock,
  twoDigits,
  utcMidnight,
  zonedParts,
} from '../dates.js';

describe('addDaysIso', () => {
  it.each([
    ['2026-11-19', 1, '2026-11-20'],
    ['2026-11-30', 1, '2026-12-01'],
    ['2026-12-31', 1, '2027-01-01'],
    ['2028-02-28', 1, '2028-02-29'],
    ['2026-03-01', -1, '2026-02-28'],
    ['2026-11-19', 0, '2026-11-19'],
  ])('%s plus %d day(s) is %s', (date, days, expected) =>
    expect(addDaysIso(date, days)).toBe(expected),
  );

  it('throws for a string that is not a date', () => {
    expect(() => addDaysIso('not-a-date', 1)).toThrow(RangeError);
  });
});

describe('daysBetween', () => {
  it.each([
    ['2026-12-09', '2026-12-30', 21],
    ['2026-12-09', '2026-12-09', 0],
    ['2026-12-30', '2027-01-02', 3],
    ['2028-02-28', '2028-03-01', 2],
    ['2026-12-10', '2026-12-09', -1],
  ])('from %s to %s is %i', (from, to, expected) => expect(daysBetween(from, to)).toBe(expected));
});

describe('utcMidnight and monthOf', () => {
  it.each([
    ['1970-01-01', Date.UTC(1970, 0, 1)],
    ['2028-02-29', Date.UTC(2028, 1, 29)],
  ])('%s starts at its UTC midnight', (isoDate, expected) =>
    expect(utcMidnight(isoDate)).toBe(expected),
  );

  it.each([
    ['2026-01-31', 1],
    ['2026-07-15', 7],
    ['2026-12-09', 12],
  ])('%s falls in month %i', (isoDate, expected) => expect(monthOf(isoDate)).toBe(expected));
});

describe('isPastDate', () => {
  it.each([
    ['2026-12-08', '2026-12-09', true],
    ['2025-12-31', '2026-01-01', true],
    ['2026-12-09', '2026-12-09', false],
    ['2026-12-10', '2026-12-09', false],
    ['2027-01-01', '2026-12-31', false],
  ])('%s before %s is %s', (date, today, expected) =>
    expect(isPastDate(date, today)).toBe(expected),
  );

  it('has one plain message for a past date', () => {
    expect(PAST_DATE_MESSAGE).toBe('Pick today or a later date.');
  });
});

describe('twoDigits', () => {
  it.each([
    [0, '00'],
    [7, '07'],
    [12, '12'],
    [123, '123'],
  ])('pads %i as %s', (n, expected) => expect(twoDigits(n)).toBe(expected));
});

describe('clock arithmetic', () => {
  it.each([0, 5, 450, 735, MINUTES_PER_DAY - 1])('%i minutes round-trips', (minutes) =>
    expect(minutesOfDay(clockOf(minutes))).toBe(minutes),
  );

  it.each([
    [450, '07:30'],
    [MINUTES_PER_DAY + 60, '01:00'],
    [-30, '23:30'],
    [90.7, '01:30'],
  ])('clockOf(%d) is %s', (minutes, expected) => expect(clockOf(minutes)).toBe(expected));

  it.each([
    [0, '12 AM'],
    [360, '6 AM'],
    [720, '12 PM'],
    [1320, '10 PM'],
    [1379, '10 PM'],
    [MINUTES_PER_DAY + 60, '1 AM'],
    [-60, '11 PM'],
  ])('twelveHourClock(%d) is %s', (minutes, expected) =>
    expect(twelveHourClock(minutes)).toBe(expected),
  );
});

describe('zoned dates and clock times', () => {
  // 18 Nov 2026, 18:42 UTC: already the 19th in India, still the 18th in Los Angeles.
  const at = Date.UTC(2026, 10, 18, 18, 42);

  it.each([
    [INDIA_TIME_ZONE, '2026-11-19', '00:12'],
    ['America/Los_Angeles', '2026-11-18', '10:42'],
    ['UTC', '2026-11-18', '18:42'],
  ])('%s shows %s at %s (the second read reuses the formatter)', (zone, date, clock) => {
    expect(zonedParts(at, zone)).toEqual({ date, clock });
    expect(localDate(at, zone)).toBe(date);
  });

  it('writes midnight as 00:00, never 24:00, and refuses an unknown zone', () => {
    expect(zonedParts(Date.UTC(2026, 10, 18, 18, 30), INDIA_TIME_ZONE).clock).toBe('00:00');
    expect(() => localDate(at, 'Mars/Olympus')).toThrow(RangeError);
  });
});
