/**
 * Checklist rules: is every task still possible, and is every rupee someone's job?
 *
 * Responsibility: catch tasks that were due before today and budget lines that have money but no
 * task to spend it, plus the one uncovered-line rule the builders reuse (coverFunded) to add those
 * tasks to the offline draft and the repair.
 * Boundary: pure rules over a `RuleContext`; they report, never repair.
 */
import { BUDGET_CATEGORIES, type BudgetCategory, type ChecklistItem } from '../schemas/planner.js';
import { countOf, daysLeftWords } from '../format.js';
import { clipText } from '../text.js';
import { CATEGORY_LABELS } from './event-types.js';
import type { BudgetAmounts } from './plan-math.js';
import { type Rule, ruleIssue } from './rule-issue.js';

/** A quoted task in a message is cut short so the whole message fits the contract's limit. */
const QUOTED_TASK_CHARS = 50;

/**
 * Budget lines that have money but no checklist task: money nobody is asked to spend.
 * @example
 * uncoveredCategories([], { ...zeroAmounts(), decor: 500 }); // ['decor']
 */
export function uncoveredCategories(
  checklist: readonly ChecklistItem[],
  amounts: Readonly<BudgetAmounts>,
): BudgetCategory[] {
  const covered = new Set(checklist.map((item) => item.category));
  return BUDGET_CATEGORIES.filter((category) => amounts[category] > 0 && !covered.has(category));
}

const tooLateRule: Rule = ({ plan, daysLeft }) => {
  const late = plan.checklist.filter((item) => item.daysBefore > daysLeft);
  const [first] = late;
  if (first === undefined) return undefined;
  return ruleIssue({
    id: 'checklist-too-late',
    area: 'checklist',
    severity: 'high',
    fixBy: 'workhorse',
    message: `${countOf(late.length, 'task')} ${late.length === 1 ? 'was' : 'were'} due before today, e.g. "${clipText(first.task, QUOTED_TASK_CHARS)}" ${countOf(first.daysBefore, 'day')} ahead; ${daysLeftWords(daysLeft)}.`,
    fix: 'Move them into the time that is left, most urgent first.',
  });
};

const uncoveredRule: Rule = ({ plan, amounts }) => {
  const missing = uncoveredCategories(plan.checklist, amounts);
  if (missing.length === 0) return undefined;
  const names = missing.map((category) => CATEGORY_LABELS[category]);
  return ruleIssue({
    id: 'checklist-uncovered',
    area: 'checklist',
    severity: 'medium',
    fixBy: 'workhorse',
    message: `Money is set aside for ${names.join(', ')} but no task spends it.`,
    fix: 'Add a task with an owner for each of these budget lines.',
  });
};

/** The checklist rules, in the order their issues are shown. */
export const CHECKLIST_RULES: readonly Rule[] = [tooLateRule, uncoveredRule];
