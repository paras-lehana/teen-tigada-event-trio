/**
 * The team's transcript: one turn per agent answer, with the sentence that describes it.
 *
 * Responsibility: turn each agent's reply into a `Turn` (who, which fix round, a one-line summary,
 * the detail behind a disclosure and the provenance), so the page can show what happened in plain
 * words; a review's detail carries its outcome as data, so the markup never reads the sentence.
 * It also holds the one rule for who settles a review's issue (the Workhorse or the reader).
 * Boundary: pure functions; the order of the turns and the requests belong to orchestrate.ts,
 * and the markup to Transcript.tsx.
 */
import { countOf } from '../../core/format.js';
import type {
  AdvocateResponse,
  EventPlan,
  MastermindResponse,
  PlanStep,
  Provenance,
  Review,
  ReviewIssue,
  WorkhorseResponse,
} from '../../core/schemas/index.js';
import { AGENTS, type AgentId } from './labels.js';
import { planChanges } from './plan-changes.js';

/**
 * How a review ended: the plan approved, sent back to the Workhorse for a fix, or stopped with
 * problems still open (nothing left the Workhorse can fix, or the fix rounds ran out).
 */
export type ReviewOutcome = 'approved' | 'sent-back' | 'stopped';

/** What a turn can open up to show. */
export type TurnDetail =
  | { readonly kind: 'steps'; readonly goal: string; readonly steps: readonly PlanStep[] }
  | {
      readonly kind: 'plan';
      readonly plan: EventPlan;
      readonly fixed: readonly ReviewIssue[];
      /** A fix round's differences from the plan sent back (plan-changes.ts); empty for a draft. */
      readonly changes: readonly string[];
    }
  | {
      readonly kind: 'review';
      readonly outcome: ReviewOutcome;
      readonly issues: readonly ReviewIssue[];
    };

export interface Turn {
  /** Unique within a run, so a list can key on it. */
  readonly id: string;
  readonly agent: AgentId;
  /** 0 for the first pass, 1 and up for each fix round. */
  readonly round: number;
  readonly summary: string;
  readonly details: TurnDetail;
  readonly provenance: Provenance;
}

/**
 * A review's issues that `who` settles, in the review's order: the Workhorse's go back for a fix,
 * the ones marked "you" wait for the reader.
 * @example
 * issuesFixedBy(review, 'workhorse').length; // 2
 */
export function issuesFixedBy(review: Review, who: ReviewIssue['fixBy']): ReviewIssue[] {
  return review.issues.filter((issue) => issue.fixBy === who);
}

function turnId(agent: AgentId, round: number): string {
  return `${agent}-${String(round)}`;
}

/**
 * The Mastermind's turn: the steps it handed on.
 * @example
 * mastermindTurn(response).summary; // 'Mastermind split the work into 4 steps'
 */
export function mastermindTurn(response: MastermindResponse): Turn {
  const { goal, steps } = response.steps;
  return {
    id: turnId('mastermind', 0),
    agent: 'mastermind',
    round: 0,
    summary: `${AGENTS.mastermind.name} split the work into ${countOf(steps.length, 'step')}`,
    details: { kind: 'steps', goal, steps },
    provenance: response.provenance,
  };
}

/**
 * The Workhorse's turn: the first draft (round 0, `fixed` empty) or a fix of the listed issues
 * in the plan sent back (`previous`).
 * @example
 * workhorseTurn(response, 1, issues, sentBack).summary; // 'Workhorse fixed 3 problems'
 */
export function workhorseTurn(
  response: WorkhorseResponse,
  round: number,
  fixed: readonly ReviewIssue[],
  previous?: EventPlan,
): Turn {
  const name = AGENTS.workhorse.name;
  return {
    id: turnId('workhorse', round),
    agent: 'workhorse',
    round,
    summary:
      round === 0
        ? `${name} drafted the schedule, budget and checklist`
        : `${name} fixed ${countOf(fixed.length, 'problem')}`,
    details: {
      kind: 'plan',
      plan: response.plan,
      fixed,
      changes: previous === undefined ? [] : planChanges(previous, response.plan),
    },
    provenance: response.provenance,
  };
}

/**
 * How a review ended. `willFix` says whether the plan goes back to the Workhorse.
 * @example
 * reviewOutcome({ verdict: 'send_back', issues }, true); // 'sent-back'
 */
function reviewOutcome(review: Review, willFix: boolean): ReviewOutcome {
  if (review.verdict === 'approved') return 'approved';
  return willFix ? 'sent-back' : 'stopped';
}

/** The sentence for a review's outcome. */
function reviewSummary(outcome: ReviewOutcome, review: Review, round: number): string {
  const name = AGENTS.advocate.name;
  const { issues } = review;
  switch (outcome) {
    case 'approved':
      return issues.length === 0
        ? `${name} approved the plan`
        : `${name} approved the plan and left ${countOf(issues.length, 'note')} for you`;
    case 'sent-back':
      return `${name} found ${countOf(issues.length, 'problem')} and sent the plan back`;
    case 'stopped': {
      const rounds = round === 0 ? '' : ` after ${countOf(round, 'fix round')}`;
      return `${name} stopped with ${countOf(issues.length, 'open problem')}${rounds}`;
    }
  }
}

/**
 * The Devil's Advocate's turn. `willFix` says whether the plan goes back to the Workhorse.
 * @example
 * advocateTurn(response, 0, true).summary; // "Devil's Advocate found 3 problems and sent the plan back"
 */
export function advocateTurn(response: AdvocateResponse, round: number, willFix: boolean): Turn {
  const { review } = response;
  const outcome = reviewOutcome(review, willFix);
  return {
    id: turnId('advocate', round),
    agent: 'advocate',
    round,
    summary: reviewSummary(outcome, review, round),
    details: { kind: 'review', outcome, issues: review.issues },
    provenance: response.provenance,
  };
}
