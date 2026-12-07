/** Stories 099–100: my own priority level A/B/C per contact; on top in that order, a filter per level, synced with my account. */
import { describe, expect, it } from 'vitest';
import type { LogEvent } from '../../../src/data/event-store';
import type { Person } from '../../../src/domain/people';
import { isProgressSettingsEvent } from '../../../src/data/progress-sync';
import { buildPriorityChange, countContacts, filterContacts, newPersonExtras, pinPriority, readPriorityLevels } from '../../../src/ui/people-helpers';

let n = 0;
const ev = (payload: LogEvent['payload'], userId = 'me'): LogEvent => ({ id: `e${++n}`, type: 'settings_changed', timestamp: '2026-12-06T05:00:00.000Z', userId, schemaVersion: 1, payload, syncedAt: null });
const person = (id: string, label: Person['label'] = null): Person => ({ personId: id, name: id, archived: false, label, doneTaskIds: [] }) as unknown as Person;

describe('readPriorityLevels', () => {
  it('keeps the latest level of each person, mine only, and ignores undone changes', () => {
    const b = ev({ priorityPerson: { personId: 'a', level: 'B' } });
    const events = [
      ev({ priorityPerson: { personId: 'a', level: 'C' } }),
      b,
      ev({ priorityPerson: { personId: 'c', level: 'A' } }, 'minh'),
      ev({ priorityPerson: { personId: 'd', level: 'A' } }),
      ev({ priorityPerson: { personId: 'd', level: null } }),
      ev({ priorityPerson: { personId: 'e', level: 'Z' } }),
    ];
    expect(Object.fromEntries(readPriorityLevels(events, new Set(['minh'])))).toEqual({ a: 'B' });
    const undone = [...events, ev({ compensates: b.id })];
    expect(Object.fromEntries(readPriorityLevels(undone, new Set(['minh'])))).toEqual({ a: 'C' });
  });
  it('reads a star from story 099 as A, and its removal as no level', () => {
    const events = [ev({ priorityPerson: { personId: 'a', on: true } }), ev({ priorityPerson: { personId: 'b', on: true } }), ev({ priorityPerson: { personId: 'b', on: false } })];
    expect(Object.fromEntries(readPriorityLevels(events, new Set()))).toEqual({ a: 'A' });
  });
  it('builds the change, which syncs as a personal setting', () => {
    const change = buildPriorityChange('a', 'B');
    expect(change).toEqual({ type: 'settings_changed', payload: { priorityPerson: { personId: 'a', level: 'B' } } });
    expect(isProgressSettingsEvent(change.payload)).toBe(true);
    expect(buildPriorityChange('a', null).payload.priorityPerson.level).toBeNull();
  });
});

describe('priority in the list', () => {
  const people = [person('x'), person('c1'), person('a1', 'KH'), person('b1'), person('a2'), person('y')];
  const levels = new Map([['a1', 'A'], ['a2', 'A'], ['b1', 'B'], ['c1', 'C']] as const);
  it('puts A, then B, then C, then the rest, each group keeping its order', () => {
    expect(pinPriority(people, levels).map((p) => p.personId)).toEqual(['a1', 'a2', 'b1', 'c1', 'x', 'y']);
  });
  it('filters and counts each level', () => {
    expect(filterContacts(people, 'prioA', levels).map((p) => p.personId).sort()).toEqual(['a1', 'a2']);
    expect(filterContacts(people, 'prioC', levels).map((p) => p.personId)).toEqual(['c1']);
    expect(countContacts(people, levels)).toMatchObject({ all: 6, prioA: 2, prioB: 1, prioC: 1, kh: 1 });
  });
});

describe('extras of a new contact', () => {
  it('writes nothing more for me without a level', () => {
    expect(newPersonExtras('p', { owner: 'me', priority: null }, { meId: 'me', spouseId: 'minh' })).toEqual([]);
  });
  it('writes Phụ trách when not only me, and the level when chosen', () => {
    expect(newPersonExtras('p', { owner: 'both', priority: 'B' }, { meId: 'me', spouseId: 'minh' })).toEqual([
      { type: 'person_updated', payload: { personId: 'p', owners: ['me', 'minh'] } },
      { type: 'settings_changed', payload: { priorityPerson: { personId: 'p', level: 'B' } } },
    ]);
    expect(newPersonExtras('p', { owner: 'spouse', priority: null }, null)).toEqual([]);
  });
});
