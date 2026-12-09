/**
 * Tests for format.ts: display numbers.
 *
 * Responsibility: rounding, Indian rupee grouping, percentages with a dash for a non-number, and
 * counted nouns ("1 guest", "2 guests", "the event is today").
 * Boundary: pure.
 */
import { describe, expect, it } from 'vitest';
import {
  countOf,
  daysLeftWords,
  formatInr,
  formatPercent,
  roundTo,
  withArticle,
} from '../format.js';

describe('format', () => {
  it.each([
    [2.345, 1, 2.3],
    [2.35, 1, 2.4],
    [1234.5678, 2, 1234.57],
    [0, 3, 0],
  ])('rounds %d to %d decimals as %d', (value, decimals, expected) =>
    expect(roundTo(value, decimals)).toBe(expected),
  );

  it.each([
    [0, '₹0'],
    [1500, '₹1,500'],
    [150000, '₹1,50,000'],
    [12345678, '₹1,23,45,678'],
    [1499.6, '₹1,500'],
    [-2500, '-₹2,500'],
  ])('writes %d rupees as %s', (amount, text) => expect(formatInr(amount)).toBe(text));

  it.each([
    [0.456, undefined, '46%'],
    [0.456, 1, '45.6%'],
    [1, undefined, '100%'],
    [0, undefined, '0%'],
    [Number.NaN, undefined, '–'],
    [Number.POSITIVE_INFINITY, 2, '–'],
  ])('writes the share %d (%s decimals) as %s', (share, decimals, text) =>
    expect(formatPercent(share, decimals)).toBe(text),
  );

  it.each([
    [1, 'guest', '1 guest'],
    [2, 'guest', '2 guests'],
    [0, 'task', '0 tasks'],
  ])('counts %d %s as %s', (count, noun, text) => expect(countOf(count, noun)).toBe(text));

  it.each([
    [0, 'the event is today'],
    [1, '1 day is left'],
    [9, '9 days are left'],
  ])('says %d days left as %s', (days, text) => expect(daysLeftWords(days)).toBe(text));

  it.each([
    ['office party', 'an office party'],
    ['college fest', 'a college fest'],
    ['Event', 'an Event'],
  ])('puts the right article before %s', (phrase, text) => expect(withArticle(phrase)).toBe(text));
});
