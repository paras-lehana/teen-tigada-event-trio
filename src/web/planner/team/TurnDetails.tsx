/**
 * What a transcript turn opens up to show.
 *
 * Responsibility: a disclosure ("See the steps", "See what changed", "See the problems") with the
 * Mastermind's goal and steps, the Workhorse's counts and the problems it fixed, or the Advocate's
 * problems. A turn with nothing to open (an approval with no notes) shows no disclosure.
 * Boundary: display only; the content comes from turns.ts.
 */
import type { ReactElement } from 'react';
import { IssueList } from '../IssueList.js';
import { AREA_LABELS } from '../labels.js';
import { type TurnDetail, countOf } from '../turns.js';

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
          <p>Problems it fixed:</p>
          <IssueList issues={detail.fixed} />
        </>
      )}
    </details>
  );
}

/** An approval with no notes has nothing to open, so it draws nothing. */
function ReviewDisclosure({
  detail,
}: {
  readonly detail: DetailOf<'review'>;
}): ReactElement | null {
  return detail.issues.length === 0 ? null : (
    <details className="why">
      <summary>See the problems</summary>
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
