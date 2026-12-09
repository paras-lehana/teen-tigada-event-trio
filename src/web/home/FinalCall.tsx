/**
 * The closing band: the proverb the product is named after, turned round, and the same action as
 * the hero.
 *
 * Responsibility: end the page on its one action. "Teen tigada, kaam bigada" says three people
 * on one job spoil it; here the last word is struck out and corrected, which is the product in
 * one line. Boundary: the Hindi carries lang="hi" and the English meaning follows it in words;
 * the strike is drawn in home.css and is still where motion is reduced.
 */
import type { ReactElement } from 'react';
import { PlanLink } from './PlanLink.js';

export function FinalCall(): ReactElement {
  return (
    <section className="final-call no-print" aria-labelledby="final-call-title">
      <p className="final-call__proverb" lang="hi">
        तीन तिगाड़ा, काम <del className="final-call__old">बिगाड़ा</del>{' '}
        <ins className="final-call__new">सुधारा</ins>
      </p>
      <h2 id="final-call-title" className="final-call__title">
        Three on one job spoil it, the saying goes. These three fix it.
      </h2>
      <p className="final-call__lead">
        Tell them your event once. Watch the plan get built, argued over and fixed, then take it to
        your calendar, your team’s WhatsApp or the printer.
      </p>
      <PlanLink tone="band" />
      <p className="final-call__promise">
        Free. No sign-up and no card. Nothing is booked or paid for you.
      </p>
    </section>
  );
}
