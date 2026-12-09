/**
 * What a fix round changed in the plan, as short lines for the transcript.
 *
 * Responsibility: compare the plan the Devil's Advocate sent back with the Workhorse's fix:
 * schedule blocks moved, added or dropped (matched by title), budget lines raised, cut, given a
 * new note, added or dropped (matched by category), and checklist tasks added, dropped or due on
 * another day (matched by wording). Boundary: pure; words only, schedule first, then budget, then checklist.
 */
import { countOf, formatInr } from '../../core/format.js';
import type {
  BudgetLine,
  ChecklistItem,
  EventPlan,
  ScheduleItem,
} from '../../core/schemas/index.js';
import { BUDGET_LINE_NAMES } from './labels.js';

/** How one part of the plan is matched between versions and how each change is worded. */
interface ChangeWords<T> {
  readonly same: (was: T, now: T) => boolean;
  readonly added: (now: T) => string;
  /** The line for a matched item that differs, or undefined when it reads the same. */
  readonly changed: (was: T, now: T) => string | undefined;
  readonly dropped: (was: T) => string;
}

function sameText(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

function timeSpan(item: ScheduleItem): string {
  return `${item.start}-${item.end}`;
}

function dueWords(daysBefore: number): string {
  return daysBefore === 0 ? 'on the day' : `${countOf(daysBefore, 'day')} before`;
}

const SCHEDULE_WORDS: ChangeWords<ScheduleItem> = {
  same: (was, now) => sameText(was.title, now.title),
  added: (now) => `Added ${timeSpan(now)} ${now.title}`,
  changed: (was, now) =>
    timeSpan(was) === timeSpan(now)
      ? undefined
      : `Moved ${now.title} from ${timeSpan(was)} to ${timeSpan(now)}`,
  dropped: (was) => `Dropped ${timeSpan(was)} ${was.title}`,
};

const BUDGET_WORDS: ChangeWords<BudgetLine> = {
  same: (was, now) => was.category === now.category,
  added: (now) => `${BUDGET_LINE_NAMES[now.category]}: added with ${formatInr(now.amount)}`,
  changed: (was, now) => {
    const name = BUDGET_LINE_NAMES[now.category];
    if (was.amount !== now.amount) {
      return `${name}: ${formatInr(was.amount)} to ${formatInr(now.amount)}`;
    }
    return sameText(was.note, now.note) ? undefined : `${name}: now covers ${now.note}`;
  },
  dropped: (was) => `${BUDGET_LINE_NAMES[was.category]}: dropped (was ${formatInr(was.amount)})`,
};

const CHECKLIST_WORDS: ChangeWords<ChecklistItem> = {
  same: (was, now) => sameText(was.task, now.task),
  added: (now) => `New task: ${now.task}`,
  changed: (was, now) =>
    was.daysBefore === now.daysBefore
      ? undefined
      : `${now.task}: due ${dueWords(now.daysBefore)}, was ${dueWords(was.daysBefore)}`,
  dropped: (was) => `Dropped task: ${was.task}`,
};

/** Each item of `after` against its first unmatched twin in `before`, then what was left over. */
function changeLines<T>(
  before: readonly T[],
  after: readonly T[],
  words: ChangeWords<T>,
): string[] {
  const rest = [...before];
  const lines = after.flatMap((now) => {
    const index = rest.findIndex((was) => words.same(was, now));
    const was = index === -1 ? undefined : rest.splice(index, 1)[0];
    if (was === undefined) return [words.added(now)];
    return words.changed(was, now) ?? [];
  });
  return [...lines, ...rest.map(words.dropped)];
}

/**
 * Every visible difference between two versions of a plan; empty when they read the same.
 * @example
 * planChanges(sentBack, fixed); // ['Moved DJ night from 21:00-23:00 to 19:00-21:30', 'Food and drinks: ₹60,000 to ₹70,000']
 */
export function planChanges(before: EventPlan, after: EventPlan): readonly string[] {
  return [
    ...changeLines(before.schedule, after.schedule, SCHEDULE_WORDS),
    ...changeLines(before.budget, after.budget, BUDGET_WORDS),
    ...changeLines(before.checklist, after.checklist, CHECKLIST_WORDS),
  ];
}
