/**
 * The Devil's Advocate's tested rules and its verdict.
 *
 * Responsibility: run every rule (budget, schedule, checklist) over a plan and return the hard
 * mistakes as review issues with stable ids, then decide the verdict: a plan goes back to the
 * Workhorse only when the Workhorse itself can fix something that matters (high or medium).
 * Problems only the user can fix (budget, date, guests) are shown, never sent back.
 * Boundary: pure; the rules themselves live in the checks-* files, and the model never judges
 * arithmetic, it only adds soft risks (risks.ts).
 */
import type { EventDetails, EventPlan, ReviewIssue, ReviewVerdict } from '../schemas/planner.js';
import { BUDGET_RULES } from './checks-budget.js';
import { CHECKLIST_RULES } from './checks-checklist.js';
import { SCHEDULE_RULES } from './checks-schedule.js';
import { type Rule, ruleContext } from './rule-issue.js';

/** Every rule, in the order the review shows them: money first, then the day, then the tasks. */
const ALL_RULES: readonly Rule[] = [...BUDGET_RULES, ...SCHEDULE_RULES, ...CHECKLIST_RULES];

/**
 * Every hard mistake in a plan, found by tested rules (source 'rule'), in a fixed order.
 * @example
 * reviewPlan(event, workhorseOffline(event, today), today); // [] for a feasible event
 */
export function reviewPlan(event: EventDetails, plan: EventPlan, today: string): ReviewIssue[] {
  const derived = ruleContext({ event, plan, today });
  return ALL_RULES.flatMap((rule) => rule(derived) ?? []);
}

/**
 * True when an issue is the Workhorse's to fix and matters enough to send the plan back.
 * @example
 * sendsBack({ fixBy: 'workhorse', severity: 'medium' }); // true
 */
export function sendsBack(issue: Pick<ReviewIssue, 'fixBy' | 'severity'>): boolean {
  return issue.fixBy === 'workhorse' && issue.severity !== 'low';
}

/**
 * 'send_back' iff some issue is the Workhorse's to fix at high or medium severity.
 * @example
 * verdictFor([]); // 'approved'
 */
export function verdictFor(issues: readonly ReviewIssue[]): ReviewVerdict {
  return issues.some(sendsBack) ? 'send_back' : 'approved';
}
