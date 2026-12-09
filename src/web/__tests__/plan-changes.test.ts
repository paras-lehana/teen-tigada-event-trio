/**
 * Tests for plan-changes.ts: what a fix round changed, line by line.
 *
 * Responsibility: moved, added and dropped schedule blocks; raised, added and dropped budget
 * lines; new, dropped and re-dated tasks; nothing for an unchanged plan. Boundary: pure.
 */
import { describe, expect, it } from 'vitest';
import type { EventPlan } from '../../core/schemas/index.js';
import { planChanges } from '../planner/plan-changes.js';
import { planFixture } from './planner-helpers.js';

describe('planChanges', () => {
  it('finds nothing when the plan reads the same, whatever the case or order', () => {
    const plan = planFixture();
    const reordered: EventPlan = {
      ...plan,
      schedule: [...plan.schedule].reverse(),
      checklist: plan.checklist.map((item) => ({ ...item, task: item.task.toUpperCase() })),
    };
    expect(planChanges(plan, reordered)).toEqual([]);
  });

  it('words each kind of change, schedule first, then budget, then checklist', () => {
    const before: EventPlan = {
      schedule: [
        { start: '18:00', end: '21:00', title: 'Dinner', owner: 'Caterer' },
        { start: '21:00', end: '23:00', title: 'DJ night', owner: 'DJ' },
      ],
      budget: [
        { category: 'food', amount: 60_000, note: 'Buffet' },
        { category: 'entertainment', amount: 20_000, note: 'DJ' },
        { category: 'venue', amount: 30_000, note: 'Lawn' },
      ],
      checklist: [
        { task: 'Book the DJ', category: 'entertainment', daysBefore: 10, owner: 'Host' },
        { task: 'Print passes', category: 'printing_gifts', daysBefore: 5, owner: 'Host' },
      ],
    };
    const after: EventPlan = {
      schedule: [
        { start: '18:00', end: '21:00', title: 'Dinner', owner: 'Caterer' },
        { start: '19:00', end: '21:30', title: 'DJ night', owner: 'DJ' },
        { start: '17:30', end: '18:00', title: 'Welcome', owner: 'Host' },
      ],
      budget: [
        { category: 'food', amount: 70_000, note: 'Buffet' },
        { category: 'contingency', amount: 10_000, note: 'Spare' },
        { category: 'venue', amount: 30_000, note: 'Lawn with a rain cover' },
      ],
      checklist: [
        { task: 'Book the DJ', category: 'entertainment', daysBefore: 0, owner: 'Host' },
        { task: 'Hire tents', category: 'venue', daysBefore: 7, owner: 'Host' },
      ],
    };
    expect(planChanges(before, after)).toEqual([
      'Moved DJ night from 21:00-23:00 to 19:00-21:30',
      'Added 17:30-18:00 Welcome',
      'Food and drinks: ₹60,000 to ₹70,000',
      'Contingency (spare money): added with ₹10,000',
      'Venue: now covers Lawn with a rain cover',
      'Entertainment: dropped (was ₹20,000)',
      'Book the DJ: due on the day, was 10 days before',
      'New task: Hire tents',
      'Dropped task: Print passes',
    ]);
  });
});
