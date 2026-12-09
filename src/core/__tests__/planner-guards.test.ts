/**
 * Tests for the guards on each agent's model answer.
 *
 * Responsibility: the Mastermind and Workhorse guards accept good answers and reject broken ones,
 * a Workhorse fix passes only when no rule would send it back, and the model-risk guard drops
 * risks that state figures the event and plan do not hold. Boundary: pure.
 */
import { describe, expect, it } from 'vitest';
import type { MastermindOutput, ModelRisks } from '../schemas/planner.js';
import {
  guardMastermind,
  guardModelRisks,
  guardWorkhorseDraft,
  guardWorkhorseFix,
} from '../planner/guards.js';
import { mastermindOffline } from '../planner/offline.js';
import { TODAY, eventOf, goodPlan } from './planner-fixtures.js';

describe('Mastermind and Workhorse guards', () => {
  const event = eventOf();
  const plan = goodPlan(event);
  const steps: MastermindOutput = mastermindOffline(event, TODAY);

  it('accepts steps covering every area with unique ids', () => {
    expect(guardMastermind(steps).ok).toBe(true);
  });

  it.each([
    ['a missing area', { ...steps, steps: steps.steps.filter((s) => s.area !== 'budget') }],
    ['a repeated id', { ...steps, steps: steps.steps.map((s) => ({ ...s, id: 'same' })) }],
  ])('rejects steps with %s', (_label, output) => {
    expect(guardMastermind(output).ok).toBe(false);
  });

  it('accepts a draft with arithmetic mistakes but rejects a repeated budget line', () => {
    const overspent = { ...plan, budget: plan.budget.map((l) => ({ ...l, amount: l.amount * 3 })) };
    expect(guardWorkhorseDraft(overspent).ok).toBe(true);
    const [first] = plan.budget;
    const repeated = { ...plan, budget: first === undefined ? [] : [first, first] };
    expect(guardWorkhorseDraft(repeated).ok).toBe(false);
    expect(guardWorkhorseFix(repeated, event, TODAY).ok).toBe(false);
  });

  it('accepts a fix only when no rule would send it back', () => {
    const overspent = { ...plan, budget: plan.budget.map((l) => ({ ...l, amount: l.amount * 3 })) };
    expect(guardWorkhorseFix(overspent, event, TODAY).ok).toBe(false);
    expect(guardWorkhorseFix(plan, event, TODAY).ok).toBe(true);
  });
});

describe('guardModelRisks', () => {
  const event = eventOf({ venue: 'outdoor' });
  const plan = goodPlan(event);

  it('keeps risks whose figures are in the event or plan, and drops invented ones', () => {
    const output: ModelRisks = {
      risks: [
        { area: 'checklist', severity: 'medium', message: 'No rain plan.', fix: 'Book tents.' },
        { area: 'budget', severity: 'high', message: 'Over by ₹98,765.', fix: 'Cut it.' },
        {
          area: 'schedule',
          severity: 'low',
          message: `Music must stop by 22:00 for ${event.guests} guests.`,
          fix: 'End by 10 PM.',
        },
      ],
    };
    const guarded = guardModelRisks(output, event, plan, TODAY);
    expect(guarded.ok && guarded.value.risks.map((r) => r.message)).toEqual([
      'No rain plan.',
      `Music must stop by 22:00 for ${event.guests} guests.`,
    ]);
  });
});
