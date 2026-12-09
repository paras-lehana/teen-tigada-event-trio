/**
 * Code-side guards on each agent's model answer.
 *
 * Responsibility: decide whether a model proposal may be shown. The Mastermind's steps must
 * cover all three plan areas with unique ids. A Workhorse first draft is rejected only when it is
 * structurally broken (a budget line twice); its arithmetic mistakes are left for the Devil's
 * Advocate to catch, which is the product's point. A Workhorse fix must pass the rules, or the
 * offline repair answers instead, so every fix round converges. The Devil's Advocate's risks
 * are filtered, never rejected: a risk that states a figure the event and plan do not contain is
 * dropped, because arithmetic belongs to the rules. Boundary: pure; a rejection is an error
 * value the job runner turns into the offline twin.
 */
import { appError } from '../errors.js';
import { figuresGrounded } from '../genai/faithfulness.js';
import { err, ok, type Result } from '../result.js';
import {
  type EventDetails,
  type EventPlan,
  type MastermindOutput,
  type ModelRisks,
  PLAN_AREAS,
} from '../schemas/planner.js';
import { reviewPlan, verdictFor } from './checks.js';
import {
  QUIET_FROM_12H,
  QUIET_FROM_CLOCK,
  QUIET_UNTIL_12H,
  QUIET_UNTIL_CLOCK,
} from './plan-math.js';

/** Figures the review prompt itself states, so a risk may quote the quiet hours. */
const QUIET_HOUR_FIGURES: readonly string[] = [
  QUIET_FROM_CLOCK,
  QUIET_UNTIL_CLOCK,
  QUIET_FROM_12H,
  QUIET_UNTIL_12H,
  'Rules, 2000',
];

function reject<T>(hint: string): Result<T> {
  return err(appError('UPSTREAM_FAILURE', undefined, hint));
}

/**
 * Accepts steps that cover the schedule, the budget and the checklist with unique ids.
 * @example
 * guardMastermind(mastermindOffline(event, today)).ok; // true
 */
export function guardMastermind(output: MastermindOutput): Result<MastermindOutput> {
  const areas = new Set(output.steps.map((s) => s.area));
  if (!PLAN_AREAS.every((area) => areas.has(area))) return reject('steps miss a plan area');
  const ids = new Set(output.steps.map((s) => s.id));
  if (ids.size !== output.steps.length) return reject('step ids repeat');
  return ok(output);
}

/**
 * Accepts any first draft whose budget names each line once; mistakes go to the review.
 * @example
 * guardWorkhorseDraft(workhorseOffline(event, today)).ok; // true
 */
export function guardWorkhorseDraft(plan: EventPlan): Result<EventPlan> {
  const categories = new Set(plan.budget.map((line) => line.category));
  if (categories.size !== plan.budget.length) return reject('a budget line repeats');
  return ok(plan);
}

/**
 * Accepts a fix only when it is well formed and no rule would send it back again.
 * @example
 * guardWorkhorseFix(repairPlan(event, plan, issues, today), event, today).ok; // true
 */
export function guardWorkhorseFix(
  plan: EventPlan,
  event: EventDetails,
  today: string,
): Result<EventPlan> {
  const draft = guardWorkhorseDraft(plan);
  if (!draft.ok) return draft;
  if (verdictFor(reviewPlan(event, plan, today)) === 'send_back') {
    return reject('the fix still breaks a rule the Workhorse owns');
  }
  return ok(plan);
}

/** Every figure the model was shown: a risk may quote these, and nothing else. */
function shownFacts(event: EventDetails, plan: EventPlan, today: string): string[] {
  return [JSON.stringify(event), JSON.stringify(plan), today, ...QUIET_HOUR_FIGURES];
}

/**
 * The guard on the model's risks: keeps only risks whose figures all appear in the event or plan.
 * It never rejects the whole answer, because a review without soft risks is still a review.
 * @example
 * guardModelRisks({ risks: [{ area: 'budget', severity: 'high', message: 'Over by ₹999', fix: 'Cut it' }] }, event, plan, today); // ok({ risks: [] })
 */
export function guardModelRisks(
  output: ModelRisks,
  event: EventDetails,
  plan: EventPlan,
  today: string,
): Result<ModelRisks> {
  const facts = shownFacts(event, plan, today);
  return ok({ risks: output.risks.filter((r) => figuresGrounded([r.message, r.fix], facts)) });
}
