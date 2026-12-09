/**
 * Tests for the event-type tables.
 *
 * Responsibility: every profile is well formed (named from the event-type labels, weights sum to
 * 1, contingency at least 5%, a task for every funded line, a template day that fits the outdoor
 * hours). Boundary: pure; expected values come from the tables.
 */
import { describe, expect, it } from 'vitest';
import { minutesOfDay } from '../dates.js';
import { BUDGET_CATEGORIES, EVENT_TYPES } from '../schemas/planner.js';
import { EVENT_TYPE_LABELS } from '../planner/event-type-labels.js';
import { EVENT_PROFILES } from '../planner/event-types.js';
import { MIN_CONTINGENCY_SHARE, QUIET_HOURS_START } from '../planner/plan-math.js';

describe.each(EVENT_TYPES)('the %s profile', (eventType) => {
  const profile = EVENT_PROFILES[eventType];

  it('is named by its event-type label', () => {
    expect(profile.label).toBe(EVENT_TYPE_LABELS[eventType]);
  });

  it('has weights that sum to 1 with at least 5% contingency', () => {
    const sum = BUDGET_CATEGORIES.reduce((s, c) => s + profile.weights[c], 0);
    expect(sum).toBeCloseTo(1, 9);
    expect(profile.weights.contingency).toBeGreaterThanOrEqual(MIN_CONTINGENCY_SHARE);
  });

  it('has a template task for every funded budget line', () => {
    const covered = new Set(profile.tasks.map((t) => t.category));
    for (const c of BUDGET_CATEGORIES)
      if (profile.weights[c] > 0) expect(covered.has(c)).toBe(true);
  });

  it('has a template day that ends by 22:00 from its usual start', () => {
    const end = minutesOfDay(profile.usualStart) + profile.durationMinutes;
    expect(end).toBeLessThanOrEqual(QUIET_HOURS_START);
    expect(profile.durationMinutes).toBe(profile.blocks.reduce((s, b) => s + b.minutes, 0));
  });
});
