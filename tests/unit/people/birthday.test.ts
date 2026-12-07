/** Story 100: a contact's birthday (day, month, optional year), shared in the household, and the upcoming ones. */
import { describe, expect, it } from 'vitest';
import type { LogEvent } from '../../../src/data/event-store';
import { birthdayText, daysUntilBirthday, formatBirthdayTyping, parseBirthdayText, upcomingBirthdays, validateBirthdayInput } from '../../../src/domain/birthday';
import { derivePeople } from '../../../src/domain/people';
import { PEOPLE_CONFIG } from '../../../src/ui/people-config';

const TODAY = { year: 2026, month: 12, day: 7 };

describe('validateBirthdayInput', () => {
  it('accepts day and month, with or without a year, and empty as none', () => {
    expect(validateBirthdayInput('10', '12', '', 2026)).toEqual({ ok: true, birthday: { day: 10, month: 12, year: null } });
    expect(validateBirthdayInput('1', '2', '1985', 2026)).toEqual({ ok: true, birthday: { day: 1, month: 2, year: 1985 } });
    expect(validateBirthdayInput(' ', '', '', 2026)).toEqual({ ok: true, birthday: null });
    expect(validateBirthdayInput('29', '2', '', 2026)).toEqual({ ok: true, birthday: { day: 29, month: 2, year: null } });
  });
  it('refuses a date that does not exist, a missing part, or a year out of range', () => {
    for (const [d, m, y] of [['31', '2', ''], ['29', '2', '2023'], ['0', '5', ''], ['10', '13', ''], ['10', '', ''], ['', '', '1990'], ['10', '12', '1899'], ['10', '12', '2027'], ['1x', '2', '']]) {
      expect(validateBirthdayInput(d, m, y, 2026)).toEqual({ ok: false });
    }
  });
});

describe('daysUntilBirthday', () => {
  it('counts the days to the next birthday, 0 on the day', () => {
    expect(daysUntilBirthday({ day: 10, month: 12, year: 1985 }, TODAY)).toBe(3);
    expect(daysUntilBirthday({ day: 7, month: 12, year: null }, TODAY)).toBe(0);
    expect(daysUntilBirthday({ day: 5, month: 12, year: null }, TODAY)).toBe(363);
    expect(daysUntilBirthday({ day: 2, month: 1, year: null }, TODAY)).toBe(26);
  });
  it('keeps 29 February on 28 February in a year without it', () => {
    expect(daysUntilBirthday({ day: 29, month: 2, year: null }, { year: 2027, month: 2, day: 28 })).toBe(0);
    expect(daysUntilBirthday({ day: 29, month: 2, year: null }, { year: 2028, month: 2, day: 28 })).toBe(1);
  });
});

describe('upcomingBirthdays', () => {
  const p = (personId: string, birthday: unknown, archived = false) => ({ personId, name: personId, archived, birthday }) as unknown as { personId: string; archived: boolean; birthday: null };
  it('lists the birthdays within the window, soonest first, without archived contacts', () => {
    const list = upcomingBirthdays([p('a', { day: 14, month: 12, year: null }), p('b', { day: 10, month: 12, year: null }), p('c', { day: 15, month: 12, year: null }), p('d', { day: 7, month: 12, year: null }, true), p('e', null), p('f', { day: 7, month: 12, year: null })], TODAY, 7);
    expect(list.map((x) => [x.person.personId, x.days])).toEqual([['f', 0], ['b', 3], ['a', 7]]);
  });
});

describe('birthday on a contact', () => {
  let n = 0;
  const ev = (type: LogEvent['type'], payload: LogEvent['payload']): LogEvent => ({ id: `e${++n}`, type, timestamp: `2026-12-0${n}T05:00:00.000Z`, userId: 'me', schemaVersion: 1, payload, syncedAt: null });
  it('is set when added, changed or cleared by an edit, and kept by an edit without it', () => {
    const added = [ev('person_added', { personId: 'a', name: 'A', birthday: { day: 10, month: 12, year: 1985 } })];
    expect(derivePeople(added, PEOPLE_CONFIG)[0]?.birthday).toEqual({ day: 10, month: 12, year: 1985 });
    const kept = [...added, ev('person_updated', { personId: 'a', note: 'x' })];
    expect(derivePeople(kept, PEOPLE_CONFIG)[0]?.birthday).toEqual({ day: 10, month: 12, year: 1985 });
    const changed = [...kept, ev('person_updated', { personId: 'a', birthday: { day: 1, month: 2, year: null } })];
    expect(derivePeople(changed, PEOPLE_CONFIG)[0]?.birthday).toEqual({ day: 1, month: 2, year: null });
    const cleared = [...changed, ev('person_updated', { personId: 'a', birthday: null })];
    expect(derivePeople(cleared, PEOPLE_CONFIG)[0]?.birthday).toBeNull();
  });
  it('comes from the merged contact when the kept one has none', () => {
    const events = [ev('person_added', { personId: 'a', name: 'A' }), ev('person_added', { personId: 'b', name: 'A', birthday: { day: 3, month: 4, year: null } }), ev('person_merged', { keepId: 'a', mergedId: 'b' })];
    expect(derivePeople(events, PEOPLE_CONFIG)[0]?.birthday).toEqual({ day: 3, month: 4, year: null });
  });
});

// Story 101: one box — digits typed in a row get the slashes; day/month alone or with the year.
describe('birthday in one box', () => {
  it('adds the slashes while typing and drops anything else', () => {
    expect(formatBirthdayTyping('1')).toBe('1');
    expect(formatBirthdayTyping('10')).toBe('10');
    expect(formatBirthdayTyping('101')).toBe('10/1');
    expect(formatBirthdayTyping('1012')).toBe('10/12');
    expect(formatBirthdayTyping('10121985')).toBe('10/12/1985');
    expect(formatBirthdayTyping('10/12/19855')).toBe('10/12/1985');
    expect(formatBirthdayTyping('10-12 x')).toBe('10/12');
  });
  it('reads day/month or day/month/year, empty as none, and refuses the rest', () => {
    expect(parseBirthdayText('10/12', 2026)).toEqual({ ok: true, birthday: { day: 10, month: 12, year: null } });
    expect(parseBirthdayText('05/09/1990', 2026)).toEqual({ ok: true, birthday: { day: 5, month: 9, year: 1990 } });
    expect(parseBirthdayText(' ', 2026)).toEqual({ ok: true, birthday: null });
    for (const t of ['1', '10/1', '10/12/19', '31/02', '29/02/2023']) expect(parseBirthdayText(t, 2026)).toEqual({ ok: false });
  });
  it('shows a saved birthday back in the box', () => {
    expect(birthdayText({ day: 5, month: 9, year: 1990 })).toBe('05/09/1990');
    expect(birthdayText({ day: 10, month: 12, year: null })).toBe('10/12');
    expect(birthdayText(null)).toBe('');
  });
});
