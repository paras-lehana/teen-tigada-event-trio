/**
 * Tests for the schedule rules.
 *
 * Responsibility: each schedule rule (end before start, order, overlap, 14 hours, the outdoor
 * quiet hours, an outdoor start too late for the usual programme) fires on a plan or event that
 * breaks it and stays silent otherwise. Boundary: pure; plans
 * are the offline draft with its schedule changed.
 */
import { describe, expect, it } from 'vitest';
import type { EventPlan, ScheduleItem } from '../schemas/planner.js';
import { reviewPlan } from '../planner/checks.js';
import { TODAY, eventOf, goodPlan, idsOf, issueById } from './planner-fixtures.js';

const event = eventOf({ eventType: 'workshop' });
const plan = goodPlan(event);

function withSchedule(schedule: ScheduleItem[]): EventPlan {
  return { ...plan, schedule };
}

function item(start: string, end: string, title = `Block ${start}`): ScheduleItem {
  return { start, end, title, owner: 'Host' };
}

describe('schedule rules', () => {
  it.each([
    ['a block that ends when it starts', [item('10:00', '10:00')], 'schedule-end-before-start'],
    ['a block that crosses midnight', [item('23:00', '01:00')], 'schedule-end-before-start'],
    ['blocks out of order', [item('11:00', '12:00'), item('10:00', '11:00')], 'schedule-order'],
    ['overlapping blocks', [item('10:00', '11:00'), item('10:59', '12:00')], 'schedule-overlap'],
  ])('flags %s as high', (_label, schedule, id) => {
    const found = issueById(reviewPlan(event, withSchedule(schedule), TODAY), id);
    expect(found).toMatchObject({ area: 'schedule', severity: 'high', fixBy: 'workhorse' });
  });

  it('accepts back-to-back blocks in order', () => {
    const schedule = [item('10:00', '11:00'), item('11:00', '12:00')];
    expect(idsOf(reviewPlan(event, withSchedule(schedule), TODAY))).toEqual([]);
  });

  it('flags a day longer than 14 hours as medium', () => {
    const long = withSchedule([item('06:00', '13:00'), item('13:00', '20:30')]);
    expect(issueById(reviewPlan(event, long, TODAY), 'schedule-too-long')).toMatchObject({
      severity: 'medium',
      fixBy: 'workhorse',
    });
    const fine = withSchedule([item('06:00', '13:00'), item('13:00', '20:00')]);
    expect(idsOf(reviewPlan(event, fine, TODAY))).not.toContain('schedule-too-long');
  });

  it('flags an outdoor block in the quiet hours, and leaves the same block alone indoors', () => {
    const outdoor = eventOf({ eventType: 'workshop', venue: 'outdoor' });
    const late = withSchedule([item('20:00', '22:30', 'Band')]);
    const found = issueById(reviewPlan(outdoor, late, TODAY), 'schedule-quiet-hours');
    expect(found).toMatchObject({ severity: 'high', fixBy: 'workhorse' });
    expect(found?.message).toContain('"Band"');
    const early = withSchedule([item('05:30', '07:00', 'Yoga')]);
    expect(idsOf(reviewPlan(outdoor, early, TODAY))).toContain('schedule-quiet-hours');
    const edge = withSchedule([item('06:00', '22:00', 'All day')]);
    expect(idsOf(reviewPlan(outdoor, edge, TODAY))).not.toContain('schedule-quiet-hours');
    expect(idsOf(reviewPlan(event, late, TODAY))).not.toContain('schedule-quiet-hours');
  });

  it.each([
    ['21:30', 'high', '30 minutes'],
    ['19:00', 'medium', '3 hours'],
    ['23:00', 'high', 'no time'],
  ] as const)(
    'asks the reader about an outdoor office party starting at %s (%s)',
    (startTime, severity, room) => {
      const party = eventOf({ eventType: 'office_party', venue: 'outdoor', startTime });
      const found = issueById(reviewPlan(party, goodPlan(party), TODAY), 'schedule-late-start');
      expect(found).toMatchObject({ area: 'schedule', severity, fixBy: 'you' });
      expect(found?.message).toContain(`leaves ${room} before loudspeakers must stop at 10 PM`);
      expect(found?.message).toContain('an office party usually runs');
      expect(found?.fix).toContain('Start by 18:30');
    },
  );

  it('leaves an outdoor start with room for the programme, and any indoor start, alone', () => {
    const onTime = eventOf({ eventType: 'office_party', venue: 'outdoor', startTime: '18:30' });
    expect(idsOf(reviewPlan(onTime, goodPlan(onTime), TODAY))).not.toContain('schedule-late-start');
    const indoors = eventOf({ eventType: 'office_party', venue: 'indoor', startTime: '21:30' });
    expect(idsOf(reviewPlan(indoors, goodPlan(indoors), TODAY))).not.toContain(
      'schedule-late-start',
    );
  });
});
