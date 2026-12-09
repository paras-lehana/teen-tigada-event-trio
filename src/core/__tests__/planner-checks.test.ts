/**
 * Tests for the review over every rule and its verdict.
 *
 * Responsibility: the offline draft meets every rule for every event type, and the verdict sends
 * back only what the Workhorse can fix at high or medium. Boundary: pure; the rules themselves
 * are tested per group in the planner-checks-* files.
 */
import { describe, expect, it } from 'vitest';
import type { ReviewIssue } from '../schemas/planner.js';
import { reviewPlan, sendsBack, verdictFor } from '../planner/checks.js';
import { EVERY_TYPE, TODAY, goodPlan } from './planner-fixtures.js';

describe.each(EVERY_TYPE)('the offline draft for $eventType', (event) => {
  it('meets every rule', () => {
    expect(reviewPlan(event, goodPlan(event), TODAY)).toEqual([]);
  });
});

describe('verdictFor', () => {
  const base: ReviewIssue = {
    id: 'sample',
    area: 'budget',
    severity: 'low',
    source: 'rule',
    fixBy: 'you',
    message: 'A sample issue.',
    fix: 'A sample fix.',
  };

  it.each([
    ['nothing', [], 'approved'],
    ['a low Workhorse issue', [{ fixBy: 'workhorse', severity: 'low' }], 'approved'],
    ['a medium issue for the user', [{ fixBy: 'you', severity: 'medium' }], 'approved'],
    ['a high issue for the user', [{ fixBy: 'you', severity: 'high' }], 'approved'],
    ['a medium Workhorse issue', [{ fixBy: 'workhorse', severity: 'medium' }], 'send_back'],
    ['a high Workhorse issue', [{ fixBy: 'workhorse', severity: 'high' }], 'send_back'],
  ] as const)('gives %s → %s', (_label, parts, expected) => {
    const issues = parts.map((part): ReviewIssue => ({ ...base, ...part }));
    expect(verdictFor(issues)).toBe(expected);
    expect(issues.some(sendsBack)).toBe(expected === 'send_back');
  });
});
