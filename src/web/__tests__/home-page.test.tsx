/**
 * The home page around the planner, as a first-time reader meets it: one action said the same
 * way at the top and at the end, links that land on the planner's first field, the three agents
 * in speaking order, every rule in code, and the questions that open on their own.
 */
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { RULE_CHECKS } from '../../core/planner/check-catalogue.js';
import { QUESTIONS, STEPS } from '../home/home-content.js';
import { jumpToPlanner } from '../home/PlanLink.js';
import { ELEMENT_IDS } from '../lib/element-ids.js';
import { HEALTH_REPLY, jsonResponse, renderApp, stubFetch } from './helpers.js';

const ACTION = 'Plan my event';
const FIRST_FIELD = 'Event type';

/** Renders home with a reduced-motion answer and a spy where jsdom has no scrolling. */
function renderHome(reducedMotion: boolean): ReturnType<typeof vi.fn> {
  stubFetch();
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: reducedMotion && query.includes('reduce'),
  }));
  renderApp('/');
  const planner = document.getElementById(ELEMENT_IDS.planner);
  const scroll = vi.fn();
  if (planner !== null) planner.scrollIntoView = scroll;
  return scroll;
}

describe('home page: one action', () => {
  it('offers the same action in the hero and in the closing band, both pointing at the planner', () => {
    renderHome(false);
    const links = screen.getAllByRole('link', { name: ACTION });
    expect(links).toHaveLength(2);
    for (const link of links) expect(link).toHaveAttribute('href', `#${ELEMENT_IDS.planner}`);
    expect(screen.getByRole('button', { name: ACTION })).toHaveAttribute('type', 'submit');
    expect(screen.getByText(/No sign-up and no card/)).toBeInTheDocument();
  });

  it.each([
    [false, 'smooth'],
    [true, 'auto'],
  ] as const)(
    'brings the planner into view and focuses its first field (reduced motion: %s)',
    async (reducedMotion, behavior) => {
      const scroll = renderHome(reducedMotion);
      const [heroLink] = screen.getAllByRole('link', { name: ACTION });
      if (heroLink === undefined) throw new Error('no hero link');
      await userEvent.click(heroLink);
      expect(scroll).toHaveBeenCalledWith({ behavior, block: 'start' });
      expect(screen.getByLabelText(FIRST_FIELD)).toHaveFocus();
    },
  );

  it('leaves the link to the browser when there is no planner on the page', () => {
    expect(jumpToPlanner()).toBe(false);
  });

  it('ends the About page with the same action, which lands on the first field', async () => {
    stubFetch(jsonResponse(HEALTH_REPLY));
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    // jsdom has no scrolling: a spy stands in on every element for this test only.
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    try {
      renderApp('/about');
      const action = await screen.findByRole('link', { name: ACTION });
      expect(action).toHaveAttribute('href', `/#${ELEMENT_IDS.planner}`);
      await userEvent.click(action);
      expect(await screen.findByLabelText(FIRST_FIELD)).toHaveFocus();
      expect(scroll).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
    } finally {
      Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
    }
  });

  it('links the second hero action to the section that names the three agents', () => {
    renderHome(false);
    const link = screen.getByRole('link', { name: 'Meet the three agents' });
    expect(link).toHaveAttribute('href', `#${ELEMENT_IDS.how}`);
    const section = document.getElementById(ELEMENT_IDS.how);
    if (section === null) throw new Error('no how-it-works section');
    const names = within(section)
      .getAllByRole('heading', { level: 3 })
      .map((heading) => heading.textContent);
    expect(names).toHaveLength(STEPS.length);
    STEPS.forEach((step, index) => expect(names[index]).toContain(step.name));
  });
});

describe('home page: the doubts it answers', () => {
  it('lists every rule in code, under the count it claims', () => {
    renderHome(false);
    const heading = screen.getByRole('heading', { name: /rules checked in code/ });
    expect(heading).toHaveTextContent(`${String(RULE_CHECKS.length)} rules`);
    const section = heading.closest('section');
    if (section === null) throw new Error('no rules section');
    expect(within(section).getAllByRole('listitem')).toHaveLength(RULE_CHECKS.length);
    for (const check of RULE_CHECKS) expect(within(section).getByText(check.words)).toBeVisible();
  });

  it('answers 6 to 12 questions, each opening its own answer', async () => {
    renderHome(false);
    expect(QUESTIONS.length).toBeGreaterThanOrEqual(6);
    expect(QUESTIONS.length).toBeLessThanOrEqual(12);
    const [first] = QUESTIONS;
    if (first === undefined) throw new Error('no questions');
    const summary = screen.getByText(first.question);
    const details = summary.closest('details');
    expect(details).not.toHaveAttribute('open');
    await userEvent.click(summary);
    expect(details).toHaveAttribute('open');
    expect(screen.getByText(first.answer)).toBeInTheDocument();
  });
});
