/**
 * The questions people ask before they trust a planner, each one opening its own answer.
 *
 * Responsibility: native <details>/<summary> pairs, so every answer opens with a click, Enter or
 * Space and works before scripts run. Boundary: the words are in home-content.ts.
 */
import type { ReactElement } from 'react';
import { QUESTIONS } from './home-content.js';

export function Faq(): ReactElement {
  return (
    <section className="home-section faq no-print" aria-labelledby="faq-title">
      <p className="kicker">Before you start</p>
      <h2 id="faq-title">Questions people ask</h2>
      <div className="faq__list">
        {QUESTIONS.map((item) => (
          <details key={item.question} className="faq__item">
            <summary className="faq__question">{item.question}</summary>
            <p className="faq__answer">{item.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
