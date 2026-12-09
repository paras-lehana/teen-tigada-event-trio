/**
 * Tests for the plan builders.
 *
 * Responsibility: the builders keep their promises: a balanced split for any weights, a note per
 * line, a task for every funded line and a checklist within the cap that keeps each line's only
 * task. Boundary: pure; expected values come from the tables.
 */
import { describe, expect, it } from 'vitest';
import { formatInr } from '../format.js';
import { BUDGET_CATEGORIES, MAX_CHECKLIST_ITEMS } from '../schemas/planner.js';
import { balanceBudget, budgetLines, coverFunded, fitChecklist } from '../planner/builders.js';
import { foodFloorTotal, minContingency, zeroAmounts } from '../planner/plan-math.js';
import { eventOf } from './planner-fixtures.js';

describe('builders', () => {
  const event = eventOf({ eventType: 'office_party', guests: 100, budget: 100_000 });

  it('raises food to its floor and keeps 5% contingency when the weights would not', () => {
    const lean = { ...zeroAmounts(), venue: 0.9, decor: 0.1 };
    const amounts = balanceBudget(event, lean);
    expect(amounts.food).toBe(foodFloorTotal(event));
    expect(amounts.contingency).toBe(minContingency(event.budget));
    expect(BUDGET_CATEGORIES.reduce((s, c) => s + amounts[c], 0)).toBe(event.budget);
  });

  it('gives the rest to contingency when only food and contingency have weight', () => {
    const amounts = balanceBudget(event, { ...zeroAmounts(), food: 0.99, contingency: 0.01 });
    expect(amounts.food + amounts.contingency).toBe(event.budget);
  });

  it('writes a note per line, keeping a note the plan had', () => {
    const lines = budgetLines({ ...zeroAmounts(), food: 4_000, venue: 1_000 }, 10, {
      venue: 'Rooftop hire',
    });
    expect(lines.map((l) => l.category)).toEqual(['venue', 'food']);
    expect(lines[0]?.note).toBe('Rooftop hire');
    expect(lines[1]?.note).toContain(`${formatInr(4_000 / 10)} a guest`);
  });

  it('adds one task per funded line without one, due within the days left', () => {
    const tasks = coverFunded([], { ...zeroAmounts(), decor: 500, food: 100 }, 1);
    expect(tasks.map((t) => t.category)).toEqual(['food', 'decor']);
    for (const t of tasks) expect(t.daysBefore).toBe(1);
  });

  it('caps a long checklist without dropping any line’s only task', () => {
    const many = Array.from({ length: MAX_CHECKLIST_ITEMS + 5 }, (_, i) => ({
      task: `Venue task ${i}`,
      category: 'venue' as const,
      daysBefore: i,
      owner: 'Host',
    }));
    const lone = {
      task: 'Only food task',
      category: 'food' as const,
      daysBefore: 1,
      owner: 'Host',
    };
    const fitted = fitChecklist([...many, lone]);
    expect(fitted).toHaveLength(MAX_CHECKLIST_ITEMS);
    expect(fitted).toContainEqual(lone);
    expect(fitted[0]?.daysBefore).toBeGreaterThanOrEqual(fitted.at(-1)?.daysBefore ?? 0);
  });
});
