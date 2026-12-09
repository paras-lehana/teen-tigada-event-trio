/**
 * What a transcript turn opens up to show.
 *
 * Responsibility: a disclosure ("See the steps", "See what changed", "See the problems", or "See
 * the notes" on an approval) with the Mastermind's goal and steps, the Workhorse's counts and, for
 * a fix, what changed in the plan and the problems it fixed, or the Advocate's problems or notes. A turn with nothing to open (an approval
 * with no notes) shows no disclosure.
 * Boundary: display only; the content comes from turns.ts.
 */
import type { ReactElement } from 'react';
import { IssueList } from '../IssueList.js';
import { AREA_LABELS } from '../labels.js';
import { countOf } from '../../../core/format.js';
import type { TurnDetail } from '../turns.js';

type DetailOf<K extends TurnDetail['kind']> = Extract<TurnDetail, { readonly kind: K }>;

function StepsDisclosure({ detail }: { readonly detail: DetailOf<'steps'> }): ReactElement {
  return (
    <details className="why">
      <summary>See the steps</summary>
      <p>Goal: {detail.goal}</p>
      <ol>
        {detail.steps.map((step, index) => (
          <li key={`${step.id}:${String(index)}`}>
            <strong>{step.title}</strong> ({AREA_LABELS[step.area]}): {step.instructions}
          </li>
        ))}
      </ol>
    </details>
  );
}

function PlanDisclosure({ detail }: { readonly detail: DetailOf<'plan'> }): ReactElement {
  const draft = detail.fixed.length === 0;
  return (
    <details className="why">
      <summary>{draft ? 'See what was drafted' : 'See what changed'}</summary>
      <p>
        {countOf(detail.plan.schedule.length, 'schedule block')},{' '}
        {countOf(detail.plan.budget.length, 'budget line')} and{' '}
        {countOf(detail.plan.checklist.length, 'checklist task')}.
      </p>
      {draft ? null : (
        <>
          {detail.changes.length === 0 ? (
            <p>The plan reads the same as before.</p>
          ) : (
            <ul>
              {detail.changes.map((line, index) => (
                <li key={`${line}:${String(index)}`}>{line}</li>
              ))}
            </ul>
          )}
          <p>Problems it fixed:</p>
          <IssueList issues={detail.fixed} />
        </>
      )}
    </details>
  );
}

/** An approval's issues are notes for the reader; an approval with none draws nothing. */
function ReviewDisclosure({
  detail,
}: {
  readonly detail: DetailOf<'review'>;
}): ReactElement | null {
  return detail.issues.length === 0 ? null : (
    <details className="why">
      <summary>{detail.outcome === 'approved' ? 'See the notes' : 'See the problems'}</summary>
      <IssueList issues={detail.issues} />
    </details>
  );
}

export interface TurnDetailsProps {
  readonly details: TurnDetail;
}

export function TurnDetails({ details }: TurnDetailsProps): ReactElement {
  switch (details.kind) {
    case 'steps':
      return <StepsDisclosure detail={details} />;
    case 'plan':
      return <PlanDisclosure detail={details} />;
    case 'review':
      return <ReviewDisclosure detail={details} />;
  }
}
