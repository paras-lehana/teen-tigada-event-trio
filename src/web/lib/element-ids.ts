/**
 * Element ids that cross component boundaries.
 *
 * Responsibility: one table for ids that one component renders and another links to or focuses,
 * so a renamed id cannot leave a skip link or a focus call pointing at nothing. Boundary: ids
 * used inside a single component come from React's useId instead.
 */
export const ELEMENT_IDS = {
  /** The main landmark: the skip link and a route change land on it. */
  main: 'main',
  /** The planner (form, team room, plan): the home page's "Plan my event" links jump to it. */
  planner: 'plan',
  /** The home page's "How it works" section: the hero's second link jumps to it. */
  how: 'how',
} as const;
