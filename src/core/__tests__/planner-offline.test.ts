/**
 * Tests for the offline Mastermind and Workhorse.
 *
 * Responsibility: the offline steps cover every area with unique ids and add the weather and
 * catch-up steps only when they apply; the offline draft adds up to the budget exactly, keeps the
 * food floor and contingency, and folds already-late tasks into one "do today" task.
 * Boundary: pure; expected values come from the tables.
 */
import { describe, expect, it } from 'vitest';
import { addDaysIso } from '../dates.js';
import { PLAN_AREAS } from '../schemas/planner.js';
import { EVENT_PROFILES } from '../planner/event-types.js';
import { mastermindOffline, workhorseOffline } from '../planner/offline.js';
import {
  amountsByCategory,
  budgetTotal,
  foodFloorTotal,
  minContingency,
} from '../planner/plan-math.js';
import { EVERY_TYPE, TODAY, eventOf } from './planner-fixtures.js';

describe('mastermindOffline', () => {
  it.each(EVERY_TYPE)('covers every area with unique ids for $eventType', (event) => {
    const { steps, goal } = mastermindOffline(event, TODAY);
    expect(new Set(steps.map((s) => s.area))).toEqual(new Set(PLAN_AREAS));
    expect(new Set(steps.map((s) => s.id)).size).toBe(steps.length);
    expect(goal).toContain(EVENT_PROFILES[event.eventType].label.toLowerCase());
  });

  it('adds a weather step outdoors and a catch-up step at short notice', () => {
    const plain = mastermindOffline(eventOf(), TODAY).steps.map((s) => s.title);
    const busy = eventOf({ venue: 'outdoor', date: addDaysIso(TODAY, 1) });
    const extra = mastermindOffline(busy, TODAY).steps.map((s) => s.title);
    expect(extra.length).toBe(plain.length + 2);
    expect(extra).toContain('Plan for the weather');
    expect(extra).toContain('Catch up on late bookings');
  });
});

describe('workhorseOffline', () => {
  it.each(EVERY_TYPE)('splits the budget exactly with the minimums kept ($eventType)', (event) => {
    for (const budget of [1_000, 33_333, 250_001, 9_999_999]) {
      const sized = { ...event, budget };
      const plan = workhorseOffline(sized, TODAY);
      const amounts = amountsByCategory(plan.budget);
      expect(budgetTotal(plan.budget)).toBe(budget);
      expect(amounts.contingency).toBeGreaterThanOrEqual(minContingency(budget));
      const feasible = foodFloorTotal(sized) + minContingency(budget) <= budget;
      if (feasible) expect(amounts.food).toBeGreaterThanOrEqual(foodFloorTotal(sized));
    }
  });

  it('starts at the given time and uses the template blocks', () => {
    const event = eventOf({ eventType: 'meetup', startTime: '09:00' });
    const plan = workhorseOffline(event, TODAY);
    expect(plan.schedule[0]?.start).toBe('09:00');
    expect(plan.schedule.map((s) => s.title)).toEqual(
      EVENT_PROFILES.meetup.blocks.map((b) => b.title),
    );
  });

  it('folds tasks that are already late into one task due today', () => {
    const event = eventOf({ eventType: 'college_fest', date: addDaysIso(TODAY, 5) });
    const plan = workhorseOffline(event, TODAY);
    const late = EVENT_PROFILES.college_fest.tasks.filter((t) => t.daysBefore > 5);
    const today = plan.checklist.find((t) => t.task.startsWith('Do today'));
    expect(today?.daysBefore).toBe(5);
    expect(today?.task).toContain(late[0]?.task.slice(0, 20));
    for (const task of plan.checklist) expect(task.daysBefore).toBeLessThanOrEqual(5);
  });
});
