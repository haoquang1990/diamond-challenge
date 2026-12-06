/** Story 099: "★ Ưu tiên" — my own starred contacts on top, a filter, synced with my account. */
import { describe, expect, it } from 'vitest';
import type { LogEvent } from '../../../src/data/event-store';
import type { Person } from '../../../src/domain/people';
import { isProgressSettingsEvent } from '../../../src/data/progress-sync';
import { buildPriorityChange, countContacts, filterContacts, newPersonExtras, pinPriority, readPriorityPeople } from '../../../src/ui/people-helpers';

let n = 0;
const ev = (payload: LogEvent['payload'], userId = 'me'): LogEvent => ({ id: `e${++n}`, type: 'settings_changed', timestamp: '2026-12-06T05:00:00.000Z', userId, schemaVersion: 1, payload, syncedAt: null });
const person = (id: string, label: Person['label'] = null): Person => ({ personId: id, name: id, archived: false, label, doneTaskIds: [] }) as unknown as Person;

describe('readPriorityPeople', () => {
  it('keeps the latest star of each person, mine only, and ignores undone changes', () => {
    const on = ev({ priorityPerson: { personId: 'a', on: true } });
    const events = [
      ev({ priorityPerson: { personId: 'b', on: true } }),
      ev({ priorityPerson: { personId: 'b', on: false } }),
      ev({ priorityPerson: { personId: 'c', on: true } }, 'minh'),
      on,
      ev({ priorityPerson: { personId: 'd', on: true } }),
      { ...ev({ compensates: 'x' }), id: 'undo' },
    ];
    expect([...readPriorityPeople(events, new Set(['minh']))].sort()).toEqual(['a', 'd']);
    const undone = [...events, ev({ compensates: on.id })];
    expect([...readPriorityPeople(undone, new Set(['minh']))]).toEqual(['d']);
  });
  it('builds the change, which syncs as a personal setting', () => {
    const change = buildPriorityChange('a', true);
    expect(change).toEqual({ type: 'settings_changed', payload: { priorityPerson: { personId: 'a', on: true } } });
    expect(isProgressSettingsEvent(change.payload)).toBe(true);
  });
});

describe('priority in the list', () => {
  const people = [person('x'), person('a', 'KH'), person('y'), person('b')];
  const star = new Set(['a', 'b']);
  it('puts starred people first, keeping the order', () => {
    expect(pinPriority(people, star).map((p) => p.personId)).toEqual(['a', 'b', 'x', 'y']);
  });
  it('filters and counts the starred people', () => {
    expect(filterContacts(people, 'priority', star).map((p) => p.personId).sort()).toEqual(['a', 'b']);
    expect(countContacts(people, star)).toMatchObject({ all: 4, priority: 2, kh: 1 });
  });
});

// Story 099: the create form offers what the edit form has (Phụ trách) and the ★.
describe('extras of a new contact', () => {
  it('writes nothing more for me without a star', () => {
    expect(newPersonExtras('p', { owner: 'me', priority: false }, { meId: 'me', spouseId: 'minh' })).toEqual([]);
  });
  it('writes Phụ trách when not only me, and the star when chosen', () => {
    expect(newPersonExtras('p', { owner: 'both', priority: true }, { meId: 'me', spouseId: 'minh' })).toEqual([
      { type: 'person_updated', payload: { personId: 'p', owners: ['me', 'minh'] } },
      { type: 'settings_changed', payload: { priorityPerson: { personId: 'p', on: true } } },
    ]);
    expect(newPersonExtras('p', { owner: 'spouse', priority: false }, null)).toEqual([]);
  });
});
