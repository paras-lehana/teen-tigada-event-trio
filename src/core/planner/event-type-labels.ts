/**
 * How each event type is named to the reader.
 *
 * Responsibility: the one label table for `EventType`, read by the event profiles and by the
 * browser's planner words. Boundary: words only.
 */
import type { EventType } from '../schemas/planner.js';

// Efficiency: the labels sit apart from the profile tables, so the browser bundle carries the six
// names without the planning data only the server uses.
export const EVENT_TYPE_LABELS: Readonly<Record<EventType, string>> = {
  college_fest: 'College fest',
  workshop: 'Workshop',
  birthday_party: 'Birthday party',
  meetup: 'Meetup',
  office_party: 'Office party',
  family_function: 'Family function',
};
