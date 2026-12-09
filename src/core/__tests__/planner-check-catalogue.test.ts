/**
 * Tests for the rule catalogue the home page shows.
 *
 * Responsibility: one line per tested rule, and every number in the words equals the rules' own
 * constant, so the page can never promise a check the code does not run. Boundary: pure.
 */
import { describe, expect, it } from 'vitest';
import { formatPercent } from '../format.js';
import { BUDGET_RULES } from '../planner/checks-budget.js';
import { CHECKLIST_RULES } from '../planner/checks-checklist.js';
import { SCHEDULE_RULES } from '../planner/checks-schedule.js';
import { CHECK_GROUP_LABELS, RULE_CHECKS } from '../planner/check-catalogue.js';
import {
  MAX_EVENT_MINUTES,
  MIN_CONTINGENCY_SHARE,
  QUIET_FROM_12H,
  QUIET_UNTIL_12H,
} from '../planner/plan-math.js';

const allWords = RULE_CHECKS.map((check) => check.words).join(' ');

describe('the rule catalogue', () => {
  it('has one line per tested rule', () => {
    const rules = BUDGET_RULES.length + SCHEDULE_RULES.length + CHECKLIST_RULES.length;
    expect(RULE_CHECKS).toHaveLength(rules);
  });

  it('names the contingency share, the longest day and the quiet hours the rules use', () => {
    expect(allWords).toContain(formatPercent(MIN_CONTINGENCY_SHARE));
    expect(allWords).toContain(`${String(MAX_EVENT_MINUTES / 60)} hours`);
    expect(allWords).toContain(`from ${QUIET_FROM_12H} to ${QUIET_UNTIL_12H}`);
  });

  it('puts every line in a labelled group and repeats no line', () => {
    for (const check of RULE_CHECKS) expect(CHECK_GROUP_LABELS[check.group]).toBeTruthy();
    expect(new Set(RULE_CHECKS.map((check) => check.words)).size).toBe(RULE_CHECKS.length);
  });
});
