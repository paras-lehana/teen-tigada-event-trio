/**
 * The hero picture: one plan slip being argued over, from first draft to the approval stamp.
 *
 * Responsibility: show the product at its moment of value. The College fest sample's numbers on
 * a paper slip; the agents' turns pinned beside it; the Devil's Advocate's red line through a
 * DJ night that runs past 10 PM in the open; the Workhorse's fix; then APPROVED. It plays once
 * (hero-slip.css) and is still under reduced motion. Boundary: decoration (aria-hidden); the
 * visible caption says in words what it shows, and the quiet-hours rule it acts out is real
 * (core/planner/checks-schedule.ts).
 */
import type { ReactElement } from 'react';
import { AgentAvatar } from '../planner/team/AgentAvatar.js';
import type { AgentId } from '../planner/labels.js';

interface Turn {
  readonly agent: AgentId;
  readonly name: string;
  readonly words: string;
}

/** The turns, in the order they appear. */
const TURNS: readonly Turn[] = [
  { agent: 'mastermind', name: 'Mastermind', words: 'Split the job into 3 steps' },
  {
    agent: 'workhorse',
    name: 'Workhorse',
    words: 'Drafted the day, the ₹ split and the checklist',
  },
  { agent: 'advocate', name: 'Devil’s Advocate', words: 'Sent back: DJ night runs past 10 PM' },
  { agent: 'workhorse', name: 'Workhorse', words: 'Fixed: the music ends at 9:30 PM' },
];

/** The slip's day, with the late block that gets struck and the block that replaces it. */
const ROWS = [
  { time: '10:00', what: 'Setup and sound check' },
  { time: '11:00', what: 'Inauguration and welcome' },
  { time: '14:30', what: 'Cultural performances' },
] as const;

/** Budget categories on the slip's bar (their widths and colours live in hero-slip.css). */
const BAR = ['venue', 'food', 'decor', 'entertainment', 'logistics', 'printing', 'spare'] as const;

export function HeroSlip(): ReactElement {
  return (
    <div className="hero-slip" aria-hidden="true">
      <ol className="slip-turns plain-list">
        {TURNS.map((turn, index) => (
          <li
            key={`${turn.agent}-${String(index)}`}
            className={`slip-turn slip-turn--${turn.agent}`}
          >
            <AgentAvatar agent={turn.agent} />
            <span className="slip-turn__words">
              <b>{turn.name}</b> {turn.words}
            </span>
          </li>
        ))}
      </ol>
      <div className="slip">
        <div className="slip__head">
          <span>College fest · Outdoor · 300 guests</span>
          <span className="slip__budget">₹1,50,000</span>
        </div>
        <ul className="slip__rows plain-list">
          {ROWS.map((row) => (
            <li key={row.time} className="slip__row">
              <span className="slip__time">{row.time}</span>
              {row.what}
            </li>
          ))}
          <li className="slip__row slip__row--struck">
            <span className="slip__time">21:00</span>
            DJ night till 11 PM
          </li>
          <li className="slip__row slip__row--fixed">
            <span className="slip__time">19:00</span>
            Music and dance till 9:30 PM
          </li>
        </ul>
        <div className="slip__bar">
          {BAR.map((part) => (
            <span key={part} className={`slip__part slip__part--${part}`} />
          ))}
        </div>
        <div className="slip__foot">
          <p className="slip__total">Planned ₹1,50,000 of ₹1,50,000</p>
          <span className="slip__stamp">Approved</span>
        </div>
      </div>
    </div>
  );
}
