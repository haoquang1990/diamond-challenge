/**
 * Story 100: a contact's birthday — day and month, the year optional — and the upcoming ones for
 * Hôm nay. It is a fact of the contact, so it lives on `person_added` / `person_updated` and is
 * shared in the household like the phone. Pure; "today" is the caller's local date.
 */

/** A birthday; `year` null when not known. */
export interface PersonBirthday {
  readonly day: number;
  readonly month: number;
  readonly year: number | null;
}

/** A local calendar date (month 1-12). */
export interface LocalDate {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

/** Result of {@link validateBirthdayInput}; `birthday` null when every box is empty. */
export type BirthdayValidation = { readonly ok: true; readonly birthday: PersonBirthday | null } | { readonly ok: false };

/** Earliest year accepted. */
const MIN_YEAR = 1900;

function daysInMonth(month: number, year: number | null): number {
  if (month === 2) return year === null || isLeap(year) ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

function isLeap(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function readInt(text: string): number | null | undefined {
  const t = text.trim();
  if (t === '') return null;
  return /^\d{1,4}$/.test(t) ? Number(t) : undefined;
}

/**
 * Checks the three boxes of the form: day and month together, the year optional (1900 to
 * `currentYear`); all empty means no birthday.
 *
 * @example
 * validateBirthdayInput('10', '12', '', 2026); // { ok: true, birthday: { day: 10, month: 12, year: null } }
 */
export function validateBirthdayInput(day: string, month: string, year: string, currentYear: number): BirthdayValidation {
  const d = readInt(day);
  const m = readInt(month);
  const y = readInt(year);
  if (d === undefined || m === undefined || y === undefined) return { ok: false };
  if (d === null && m === null && y === null) return { ok: true, birthday: null };
  if (d === null || m === null) return { ok: false };
  if (y !== null && (y < MIN_YEAR || y > currentYear)) return { ok: false };
  if (m < 1 || m > 12 || d < 1 || d > daysInMonth(m, y)) return { ok: false };
  return { ok: true, birthday: { day: d, month: m, year: y } };
}

/** Reads a stored birthday; undefined when the payload has none or it is malformed, null when cleared. */
export function readBirthday(raw: unknown): PersonBirthday | null | undefined {
  if (raw === null) return null;
  if (typeof raw !== 'object' || raw === undefined) return undefined;
  const r = raw as { day?: unknown; month?: unknown; year?: unknown };
  const year = typeof r.year === 'number' ? r.year : null;
  if (typeof r.day !== 'number' || typeof r.month !== 'number') return undefined;
  if (!Number.isInteger(r.day) || !Number.isInteger(r.month) || r.month < 1 || r.month > 12 || r.day < 1 || r.day > daysInMonth(r.month, year)) return undefined;
  return { day: r.day, month: r.month, year };
}

function dayNumber(year: number, month: number, day: number): number {
  return Math.round(Date.UTC(year, month - 1, day) / 86400000);
}

function birthdayIn(b: PersonBirthday, year: number): number {
  const day = b.month === 2 && b.day === 29 && !isLeap(year) ? 28 : b.day;
  return dayNumber(year, b.month, day);
}

/** Days from `today` to the next birthday (0 on the day); 29 February falls on the 28th in other years. */
export function daysUntilBirthday(b: PersonBirthday, today: LocalDate): number {
  const now = dayNumber(today.year, today.month, today.day);
  const thisYear = birthdayIn(b, today.year);
  return thisYear >= now ? thisYear - now : birthdayIn(b, today.year + 1) - now;
}

/** One upcoming birthday. */
export interface UpcomingBirthday<T> {
  readonly person: T;
  readonly days: number;
}

/** Birthdays of non-archived contacts within `windowDays` (inclusive), soonest first. */
export function upcomingBirthdays<T extends { readonly archived: boolean; readonly birthday?: PersonBirthday | null }>(
  people: readonly T[],
  today: LocalDate,
  windowDays: number,
): UpcomingBirthday<T>[] {
  const out: UpcomingBirthday<T>[] = [];
  for (const person of people) {
    if (person.archived || person.birthday == null) continue;
    const days = daysUntilBirthday(person.birthday, today);
    if (days <= windowDays) out.push({ person, days });
  }
  return out.sort((a, b) => a.days - b.days);
}

/** The local date of `now`. */
export function localDate(now: Date): LocalDate {
  return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
}

/** Story 101: the one-box birthday as typed: digits only (at most 8) with the slashes added, "10/12/1985". */
export function formatBirthdayTyping(raw: string): string {
  const d = raw.replace(/\D/g, '').slice(0, 8);
  return d.slice(0, 2) + (d.length > 2 ? `/${d.slice(2, 4)}` : '') + (d.length > 4 ? `/${d.slice(4)}` : '');
}

/** Story 101: reads the one-box birthday: "dd/mm" or "dd/mm/yyyy" (empty: none). */
export function parseBirthdayText(text: string, currentYear: number): BirthdayValidation {
  const d = text.replace(/\D/g, '');
  if (d === '') return { ok: true, birthday: null };
  if (d.length !== 4 && d.length !== 8) return { ok: false };
  return validateBirthdayInput(d.slice(0, 2), d.slice(2, 4), d.slice(4), currentYear);
}

/** Story 101: a saved birthday as the box shows it, "05/09/1990" or "10/12"; '' for none. */
export function birthdayText(b: PersonBirthday | null): string {
  if (b === null) return '';
  const dm = `${String(b.day).padStart(2, '0')}/${String(b.month).padStart(2, '0')}`;
  return b.year === null ? dm : `${dm}/${b.year}`;
}
