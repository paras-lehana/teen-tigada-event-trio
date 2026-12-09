/**
 * Reader-facing number formatting.
 *
 * Responsibility: turn numbers into the strings the web, share text and offline writers show:
 * rounding, rupees with Indian digit grouping (₹1,50,000), percentages, counted nouns ("1 day",
 * "3 days") and the days left before an event. Boundary: formatting
 * only; calculations keep full precision and round once, here, for display. Text clipping lives
 * in text.ts.
 */

/** `en-IN` gives the lakh grouping (1,50,000) Indian readers expect. */
const INDIAN_GROUPING = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
const RUPEE_SIGN = '₹';
const PERCENT_SCALE = 100;
/** Shown for a share that is not a finite number, instead of "NaN%". */
const NO_VALUE = '–';

/**
 * Rounds to a number of decimals, so tables and sentences agree.
 * @example
 * roundTo(2.345, 1); // 2.3
 */
export function roundTo(value: number, decimals: number): number {
  const scale = 10 ** decimals;
  return Math.round(value * scale) / scale;
}

/**
 * Rupees with Indian digit grouping, rounded to whole rupees.
 * @example
 * formatInr(150000); // '₹1,50,000'
 * formatInr(-2500); // '-₹2,500'
 */
export function formatInr(amount: number): string {
  const sign = amount < 0 ? '-' : '';
  return `${sign}${RUPEE_SIGN}${INDIAN_GROUPING.format(Math.abs(Math.round(amount)))}`;
}

/**
 * A 0–1 share as a percentage with a fixed number of decimals.
 * @example
 * formatPercent(0.456); // '46%'
 * formatPercent(0.456, 1); // '45.6%'
 */
export function formatPercent(share: number, decimals = 0): string {
  if (!Number.isFinite(share)) return NO_VALUE;
  return `${roundTo(share * PERCENT_SCALE, decimals)}%`;
}

/**
 * A count with its noun, singular for one: "1 problem", "3 problems".
 * @example
 * countOf(3, 'problem'); // '3 problems'
 */
export function countOf(count: number, noun: string): string {
  return `${String(count)} ${noun}${count === 1 ? '' : 's'}`;
}

/**
 * A phrase after "a" or "an", picked by its first letter; enough for the event-type labels.
 * @example
 * withArticle('office party'); // 'an office party'
 * withArticle('college fest'); // 'a college fest'
 */
export function withArticle(phrase: string): string {
  return `${/^[aeiou]/i.test(phrase) ? 'an' : 'a'} ${phrase}`;
}

/**
 * How many days are left before the event, as a clause: today, one day, or several.
 * @example
 * daysLeftWords(0); // 'the event is today'
 * daysLeftWords(1); // '1 day is left'
 * daysLeftWords(9); // '9 days are left'
 */
export function daysLeftWords(daysLeft: number): string {
  if (daysLeft <= 0) return 'the event is today';
  return `${countOf(daysLeft, 'day')} ${daysLeft === 1 ? 'is' : 'are'} left`;
}
