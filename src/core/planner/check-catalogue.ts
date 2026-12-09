/**
 * The Devil's Advocate's tested rules, in words for the reader.
 *
 * Responsibility: one plain line per rule in checks-budget.ts, checks-schedule.ts and
 * checks-checklist.ts, grouped the way the home page shows them. Boundary: words only, so the
 * browser carries the list without the rules; the core tests keep it as long as the rule lists
 * and check its numbers against the rules' own constants.
 */

/** How the home page groups the rules. */
export type CheckGroup = 'money' | 'time' | 'tasks';

export interface RuleCheck {
  readonly group: CheckGroup;
  readonly words: string;
}

export const CHECK_GROUP_LABELS: Readonly<Record<CheckGroup, string>> = {
  money: 'Money',
  time: 'Timings',
  tasks: 'Tasks and dates',
};

/** One line per rule, in the order the rule files run them (budget, schedule, checklist). */
export const RULE_CHECKS: readonly RuleCheck[] = [
  { group: 'money', words: 'The budget can pay for food for every guest and keep a buffer.' },
  { group: 'money', words: 'The budget lines add up to exactly your budget, to the rupee.' },
  { group: 'money', words: 'At least 5% of the budget is kept aside for surprises.' },
  { group: 'money', words: 'Food gets enough money per guest for this kind of event.' },
  { group: 'tasks', words: 'Enough days are left to plan this kind of event.' },
  { group: 'time', words: 'No block ends before it starts.' },
  { group: 'time', words: 'The blocks run in time order.' },
  { group: 'time', words: 'No two blocks clash.' },
  { group: 'time', words: 'The day lasts 14 hours or less.' },
  {
    group: 'time',
    words: 'Outdoors, no loudspeakers from 10 PM to 6 AM (Noise Pollution Rules, 2000).',
  },
  {
    group: 'time',
    words: 'Outdoors, your start time leaves room for the usual programme before 10 PM.',
  },
  { group: 'tasks', words: 'No task is already overdue for your date.' },
  { group: 'tasks', words: 'Every line that gets money has a task that spends it.' },
];
