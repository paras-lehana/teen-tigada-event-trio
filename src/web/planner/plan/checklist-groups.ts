/**
 * The checklist as the reader should work through it: real due dates, grouped by how soon.
 *
 * Responsibility: a task's due date is the event date minus its `daysBefore`; tasks fall into
 * "Next 7 days", "In 8 to 21 days", "Later" and "On the day" by how far the due date is from today.
 * Boundary: pure; `today` is passed in (India's date), and the markup is ChecklistSection's.
 */
import { addDaysIso } from '../../../core/dates.js';
import type { ChecklistItem } from '../../../core/schemas/index.js';
import { daysBetween } from '../../lib/day-format.js';

const CHECKLIST_GROUP_IDS = ['week', 'fortnight', 'later', 'day'] as const;
export type ChecklistGroupId = (typeof CHECKLIST_GROUP_IDS)[number];

const CHECKLIST_GROUP_LABELS: Readonly<Record<ChecklistGroupId, string>> = {
  week: 'Next 7 days',
  fortnight: 'In 8 to 21 days',
  later: 'Later',
  day: 'On the day',
};

/** A due date up to a week away is in the next 7 days; up to three weeks away, in 8 to 21. */
const WEEK_DAYS = 7;
const FORTNIGHT_END_DAYS = 21;

/** One checklist task with its place in the plan (for a stable key) and its real due date. */
export interface DueTask {
  readonly index: number;
  readonly task: ChecklistItem;
  readonly due: string;
}

export interface TaskGroup {
  readonly id: ChecklistGroupId;
  readonly label: string;
  readonly tasks: readonly DueTask[];
}

/**
 * The date a task is due: the event date minus its `daysBefore`.
 * @example
 * dueDate('2026-12-30', 14); // '2026-12-16'
 */
function dueDate(eventDate: string, daysBefore: number): string {
  return addDaysIso(eventDate, -daysBefore);
}

function groupOf(task: DueTask, today: string): ChecklistGroupId {
  if (task.task.daysBefore === 0) return 'day';
  const daysAway = daysBetween(today, task.due);
  if (daysAway <= WEEK_DAYS) return 'week';
  return daysAway <= FORTNIGHT_END_DAYS ? 'fortnight' : 'later';
}

/**
 * The non-empty groups in working order, each with its tasks by due date.
 * @example
 * groupChecklist(plan.checklist, '2026-12-30', '2026-12-09').map((group) => group.label);
 * // ['Next 7 days', 'In 8 to 21 days', 'On the day']
 */
export function groupChecklist(
  items: readonly ChecklistItem[],
  eventDate: string,
  today: string,
): readonly TaskGroup[] {
  const tasks = items.map((task, index) => ({
    index,
    task,
    due: dueDate(eventDate, task.daysBefore),
  }));
  return CHECKLIST_GROUP_IDS.map((id) => ({
    id,
    label: CHECKLIST_GROUP_LABELS[id],
    tasks: tasks
      .filter((task) => groupOf(task, today) === id)
      .sort((a, b) => a.due.localeCompare(b.due) || a.index - b.index),
  })).filter((group) => group.tasks.length > 0);
}
