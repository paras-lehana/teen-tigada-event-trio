/**
 * "Verified by the Devil's Advocate": how the last review ended and what still needs the reader.
 *
 * Responsibility: say plainly whether the plan was approved, list "Needs your decision" (issues
 * only the reader can settle, with the advice to act on), the advice left on an approved plan
 * and, when the fix rounds ran out, the problems still open. Boundary: display only; the split of
 * issues is plan-view-model.ts's, and the verdict's words and the lists' titles are labels.ts's.
 */
import type { ReactElement } from 'react';
import type { Review, ReviewIssue } from '../../../core/schemas/index.js';
import { IssueList } from '../IssueList.js';
import { ISSUE_GROUP_TITLES, STANDING_WORDS } from '../labels.js';
import { planStanding, reviewBuckets } from './plan-view-model.js';

interface IssueGroupProps {
  /** The group's modifier class, which sets its accent. */
  readonly tone: 'decide' | 'open' | 'worth';
  readonly title: string;
  /** A sentence under the title saying what to do with the list. */
  readonly intro?: string;
  readonly issues: readonly ReviewIssue[];
}

/** One titled list of issues; an empty list draws nothing, so its heading never stands alone. */
function IssueGroup({ tone, title, intro, issues }: IssueGroupProps): ReactElement | null {
  if (issues.length === 0) return null;
  return (
    <div className={`checked-group checked-group--${tone}`}>
      <h4 className="group-title">{title}</h4>
      {intro === undefined ? null : <p>{intro}</p>}
      <IssueList issues={issues} />
    </div>
  );
}

export interface CheckedSectionProps {
  readonly review: Review;
}

export function CheckedSection({ review }: CheckedSectionProps): ReactElement {
  const { needsYou, stillOpen, worthChecking } = reviewBuckets(review);
  const words = STANDING_WORDS[planStanding(review)];
  const nothingOpen = [needsYou, stillOpen, worthChecking].every((issues) => issues.length === 0);
  return (
    <div className="stack">
      <p className={`verdict verdict--${words.tone}`}>
        <strong>{words.title}</strong>
        {words.detail}
      </p>
      <IssueGroup
        tone="decide"
        title={ISSUE_GROUP_TITLES.needsYou}
        intro="Only you can change the budget, the date or the guest count. Here is what to do."
        issues={needsYou}
      />
      <IssueGroup tone="open" title={ISSUE_GROUP_TITLES.stillOpen} issues={stillOpen} />
      <IssueGroup
        tone="worth"
        title={ISSUE_GROUP_TITLES.worthChecking}
        intro="Advice from the last review. It does not block the plan."
        issues={worthChecking}
      />
      {nothingOpen ? <p>No open problems. Every rule the code checks passed.</p> : null}
    </div>
  );
}
