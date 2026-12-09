/**
 * Tests for the checklist rules.
 *
 * Responsibility: each checklist rule (already late, funded line without a task) fires on a plan
 * that breaks it and stays silent otherwise, and the uncovered-line rule ignores a line with no
 * money. Boundary: pure; plans are the offline draft with its checklist changed.
 */
import { describe, expect, it } from 'vitest';
import { addDaysIso } from '../dates.js';
import { uncoveredCategories } from '../planner/checks-checklist.js';
import { reviewPlan } from '../planner/checks.js';
import { CATEGORY_LABELS } from '../planner/event-types.js';
import { amountsByCategory } from '../planner/plan-math.js';
import { TODAY, eventOf, goodPlan, idsOf, issueById } from './planner-fixtures.js';

const event = eventOf({ eventType: 'workshop' });
const plan = goodPlan(event);

describe('checklist rules', () => {
  it('flags tasks due before today as high, naming how many days are left', () => {
    const soon = eventOf({ eventType: 'workshop', date: addDaysIso(TODAY, 2) });
    const lateTask = {
      task: 'Book the room',
      category: 'venue',
      daysBefore: 9,
      owner: 'Host',
    } as const;
    const draft = goodPlan(soon);
    const issues = reviewPlan(soon, { ...draft, checklist: [...draft.checklist, lateTask] }, TODAY);
    const found = issueById(issues, 'checklist-too-late');
    expect(found).toMatchObject({ severity: 'high', fixBy: 'workhorse', area: 'checklist' });
    expect(found?.message).toContain('2 days are left');
    expect(idsOf(reviewPlan(soon, draft, TODAY))).not.toContain('checklist-too-late');
  });

  it('flags funded budget lines that no task spends', () => {
    const noDecor = plan.checklist.filter((t) => t.category !== 'decor');
    const issues = reviewPlan(event, { ...plan, checklist: noDecor }, TODAY);
    const found = issueById(issues, 'checklist-uncovered');
    expect(found).toMatchObject({ severity: 'medium', fixBy: 'workhorse' });
    expect(found?.message).toContain(CATEGORY_LABELS.decor);
    expect(uncoveredCategories(noDecor, amountsByCategory(plan.budget))).toEqual(['decor']);
  });

  it('does not ask for a task for a line with no money', () => {
    const budget = plan.budget.filter((line) => line.category !== 'decor');
    const checklist = plan.checklist.filter((t) => t.category !== 'decor');
    expect(uncoveredCategories(checklist, amountsByCategory(budget))).toEqual([]);
  });
});
