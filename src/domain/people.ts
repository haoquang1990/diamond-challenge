/**
 * People (Người) model: derived from the event log, never stored.
 * Covers the person list, stage-change XP rules, activity ownership and the
 * 30x30 counts (design/gdd/crm.md; story-008-people-model).
 *
 * Pure and deterministic: no clock, no I/O. Undo uses the log-wide convention
 * `payload.compensates` (same rule as computeProgress). Stage-change XP lives
 * in the event's `payload.xp`, so computeProgress sums it without changes.
 *
 * Merges (story 026): `person_merged` / `person_not_duplicate` are resolved at read time by
 * {@link deriveMerges}; neither carries `xp`, so merging or splitting never changes total XP.
 */
import { readBirthday } from './birthday';
import type { PersonBirthday } from './birthday';
import type { LogEvent, NewEvent } from '../data/event-store';

/** Id of the stage counted as "Khách hàng" in the 30x30 board. */
export const CUSTOMER_STAGE_ID = 'customer';
/** Id of the stage counted as F1 (NPP tuyến dưới) in the 30x30 board. */
export const F1_STAGE_ID = 'downline';
/** Marker owner for an activity whose `personId` has no `person_added` ("Người không rõ"). */
export const UNKNOWN_PERSON_ID = '__unknown_person__';

/** Label shown on a person: customer (KH) or distributor downline (NPP). */
export type PersonLabel = 'KH' | 'NPP';

/** Legacy stage id -> task id it implies when the stage earned XP (read-only legacy migration). */
const LEGACY_STAGE_TASKS: Readonly<Record<string, string>> = { contacted: 'contact', demoed: 'demo', heard_opp: 'opp' };
/** Legacy `activity_logged` types (no `taskId`) that count as a done task for their person. */
const LEGACY_ACTIVITY_TASKS: ReadonlySet<string> = new Set(['demo', 'opp']);
/** Activity type that is not a contact with a person (adding a name). */
const ADD_NAME_ACTIVITY = 'add_name';
/** Valid phone number digit count (inclusive). */
export const PHONE_MIN_DIGITS = 6;
/** Valid phone number digit count (inclusive). */
export const PHONE_MAX_DIGITS = 15;

/** A validated person task definition (config `personTasks`). */
export interface PersonTaskDef {
  readonly id: string;
  /** Player-facing (Vietnamese) name. */
  readonly name: string;
  readonly xp: number;
  /** Repeatable tasks stay pending after completion. */
  readonly repeatable: boolean;
  /** Label this task gives the person, if any. */
  readonly label?: PersonLabel;
  /** Story 085: quick choices shown above the note (one may be picked), and their question. */
  readonly quickNotes?: readonly string[];
  readonly quickNotesPrompt?: string;
  /** 2026-12-02: several quick choices may be picked (Demo). */
  readonly quickNotesMulti?: boolean;
}

/** A validated country calling code (config `countryCodes`); the first is the default. */
export interface CountryCodeDef {
  readonly code: string;
  readonly name: string;
}

/** A person's phone: calling code plus digits only. */
export interface PersonPhone {
  readonly country: string;
  readonly number: string;
}

/** A contact absorbed into another by a merge (shown as "Đã gộp" with a "Tách" button). */
export interface AbsorbedPerson {
  readonly personId: string;
  readonly name: string;
  /** Id of the active `person_merged` event; the split compensates it. */
  readonly mergeEventId: string;
}

/** Inclusive digit-count bounds of a valid Amway code (config `amwayCodeDigits`). */
export interface AmwayCodeDigits {
  readonly min: number;
  readonly max: number;
}

/** A validated person stage definition. */
export interface PersonStageDef {
  readonly id: string;
  /** Player-facing (Vietnamese) name. */
  readonly name: string;
  /** XP for first entering this stage from the previous one. */
  readonly xp: number;
}

/** 30x30 board thresholds. */
export interface PeopleTargets {
  readonly contactsTarget: number;
  readonly customersTarget: number;
  readonly f1Target: number;
}

/** Validated people configuration. */
export interface PeopleConfig {
  /** Ordered stages; the first is the starting stage. Never empty. */
  readonly stages: readonly PersonStageDef[];
  readonly targets: PeopleTargets;
  /** Person tasks in display order (additive; absent means none). */
  readonly tasks?: readonly PersonTaskDef[];
  /** Country calling codes, default first (additive; absent means none). */
  readonly countryCodes?: readonly CountryCodeDef[];
  /** Amway code digit bounds (additive; absent means the fallback bounds). */
  readonly amwayCodeDigits?: AmwayCodeDigits;
  /** Max edit distance for "same name" duplicates (additive; absent means the fallback, 0 = exact only). */
  readonly duplicateNameMaxDistance?: number;
  /** Max days an activity may be back-dated (additive; absent means the fallback). */
  readonly activityBackdateDays?: number;
  /** Max length of an activity note (additive; absent means the fallback). */
  readonly activityNoteMaxLength?: number;
}

/** Result of {@link parsePeopleConfig}. */
export interface PeopleConfigResult extends PeopleConfig {
  readonly tasks: readonly PersonTaskDef[];
  readonly countryCodes: readonly CountryCodeDef[];
  readonly amwayCodeDigits: AmwayCodeDigits;
  readonly duplicateNameMaxDistance: number;
  readonly activityBackdateDays: number;
  readonly activityNoteMaxLength: number;
  /** Human-readable problems; empty when the config is valid. */
  readonly problems: readonly string[];
}

/** A person derived from the log. */
export interface Person {
  readonly personId: string;
  readonly name: string;
  readonly note: string;
  readonly archived: boolean;
  /** Current stage id. */
  readonly stageId: string;
  /** Ids of stages this person already earned XP for (non-compensated change with xp > 0). */
  readonly stageXpAwarded: readonly string[];
  /** Derived label; absent or null means none. */
  readonly label?: PersonLabel | null;
  /** Latest phone, or null/absent when none. */
  readonly phone?: PersonPhone | null;
  /** Other phones kept by merges (different from `phone`); absent or empty when none. */
  readonly phones?: readonly PersonPhone[];
  /** Contacts merged into this one by an active merge (flat, also those absorbed earlier by them). */
  readonly absorbed?: readonly AbsorbedPerson[];
  /** Latest valid Amway code (normalized digits), or null/absent when none. Lives on the person, never on the label. */
  readonly amwayCode?: string | null;
  /** Supabase user id of the account created for this person (story 024), or null/absent when none. */
  readonly linkedUserId?: string | null;
  /** Ids of tasks done at least once (informational: every task stays available, crm rule 4). */
  readonly doneTaskIds?: readonly string[];
  /** Timestamp of the event that set the currently effective label; null when none. */
  readonly labelledAt?: string | null;
  /** Latest contact timestamp (falls back to the add timestamp). */
  readonly lastContactAt?: string;
  /** When the person became NPP (= labelledAt when label is NPP), else null. */
  readonly nppAt?: string | null;
  /** Accounts that added this contact or a contact merged into it (story 064), first adder first. */
  readonly addedBy?: readonly string[];
  /** Accounts that look after it ("Phụ trách", story 066), set in Sửa thông tin; absent means {@link addedBy}. */
  readonly owners?: readonly string[];
  /** Story 100: birthday, or null/absent when none. */
  readonly birthday?: PersonBirthday | null;
}

/** Result of {@link buildTaskCompletionEvent}. */
export type TaskCompletionResult =
  | { readonly ok: true; readonly xp: number; readonly event: NewEvent }
  | { readonly ok: false; readonly reason: 'archived' | 'unknown_task' | 'already_done' };

/** Result of {@link validatePhone}. `phone` is null for an empty number (no phone). */
export type PhoneValidation =
  | { readonly ok: true; readonly phone: PersonPhone | null }
  | { readonly ok: false; readonly reason: 'unknown_country' | 'not_digits' | 'bad_length' | 'bad_vn' };

/** Result of {@link validateAmwayCode}. `code` is null for an empty input (no code). */
export type AmwayCodeValidation = { readonly ok: true; readonly code: string | null } | { readonly ok: false };

/** Result of {@link planStageChange}. */
export type StageChangePlan = { readonly ok: true; readonly xp: number } | { readonly ok: false; readonly reason: 'unknown_stage' };

/** Result of {@link buildStageChangeEvent}. */
export type StageChangeResult =
  | { readonly ok: true; readonly xp: number; readonly event: NewEvent }
  | { readonly ok: false; readonly reason: 'unknown_stage' };

/** Result of {@link validatePersonName}. */
export type NameValidation = { readonly ok: true; readonly name: string } | { readonly ok: false; readonly reason: 'empty' };

/** Result of {@link findDuplicateNames}. */
export interface DuplicateNameResult {
  /** True when another non-archived person has the same name (warning, not an error). */
  readonly duplicate: boolean;
  readonly matches: readonly Person[];
}

/** 30x30 counts over non-archived people. */
export interface PeopleStats {
  readonly customers: number;
  readonly f1: number;
  readonly contacts: number;
  /** customers >= customersTarget AND f1 >= f1Target. */
  readonly achieved: boolean;
  /** contacts >= contactsTarget. */
  readonly contactsMet: boolean;
}

/**
 * Safe fallbacks used when a config field is invalid. The single starting
 * stage carries no gameplay value; unreachable targets mean "never achieved".
 */
const FALLBACK_STAGES: readonly PersonStageDef[] = [{ id: 'acquaintance', name: 'Người quen', xp: 0 }];
/** Safe bounds used when `amwayCodeDigits` is missing or invalid. */
const FALLBACK_AMWAY_DIGITS: AmwayCodeDigits = { min: 4, max: 15 };
/** Safe max name distance used when `duplicateNameMaxDistance` is missing or invalid. */
const FALLBACK_NAME_DISTANCE = 1;
const FALLBACK_BACKDATE_DAYS = 7;
const FALLBACK_NOTE_MAX_LENGTH = 500;
const UNREACHABLE_TARGET = Number.MAX_SAFE_INTEGER;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0;
}

function parseStages(raw: unknown, problems: string[]): readonly PersonStageDef[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    problems.push('personStages: expected a non-empty array');
    return FALLBACK_STAGES;
  }
  const stages: PersonStageDef[] = [];
  const seen = new Set<string>();
  let ok = true;
  (raw as unknown[]).forEach((item, index) => {
    const where = `personStages[${index}]`;
    if (!isRecord(item) || !isNonEmptyString(item.id) || !isNonEmptyString(item.name)) {
      problems.push(`${where}: needs a non-empty id and name`);
      ok = false;
      return;
    }
    const { id, name, xp } = item;
    if (typeof xp !== 'number' || !Number.isInteger(xp) || xp < 0) {
      problems.push(`${where} (${id}): xp must be an integer >= 0`);
      ok = false;
      return;
    }
    if (seen.has(id)) {
      problems.push(`${where} (${id}): duplicate id`);
      ok = false;
      return;
    }
    seen.add(id);
    stages.push({ id, name, xp });
  });
  if (ok && stages[0]?.xp !== 0) {
    problems.push('personStages: the first stage must have xp 0');
    ok = false;
  }
  return ok ? stages : FALLBACK_STAGES;
}

function parseTargets(raw: unknown, problems: string[]): PeopleTargets {
  const source = isRecord(raw) ? raw : {};
  if (!isRecord(raw)) problems.push('target30x30: expected an object');
  const read = (key: keyof PeopleTargets): number => {
    const value = source[key];
    if (isPositiveInteger(value)) return value;
    if (isRecord(raw)) problems.push(`target30x30.${key}: must be a positive integer`);
    return UNREACHABLE_TARGET;
  };
  return { contactsTarget: read('contactsTarget'), customersTarget: read('customersTarget'), f1Target: read('f1Target') };
}

/**
 * Validates raw `personTasks`. Never throws; invalid items are skipped and
 * reported, an unusable list gives an empty task list.
 *
 * @example
 * const { tasks, problems } = parsePersonTasks(gameConfig.personTasks);
 */
export function parsePersonTasks(raw: unknown): { tasks: readonly PersonTaskDef[]; problems: readonly string[] } {
  const problems: string[] = [];
  if (!Array.isArray(raw)) return { tasks: [], problems: ['personTasks: expected an array'] };
  const tasks: PersonTaskDef[] = [];
  const seen = new Set<string>();
  (raw as unknown[]).forEach((item, index) => {
    const where = `personTasks[${index}]`;
    if (!isRecord(item) || !isNonEmptyString(item.id) || !isNonEmptyString(item.name)) {
      problems.push(`${where}: needs a non-empty id and name`);
      return;
    }
    const { id, name, xp, repeatable, label, quickNotes, quickNotesPrompt, quickNotesMulti } = item;
    if (typeof xp !== 'number' || !Number.isInteger(xp) || xp < 0) {
      problems.push(`${where} (${id}): xp must be an integer >= 0`);
      return;
    }
    if (seen.has(id)) {
      problems.push(`${where} (${id}): duplicate id`);
      return;
    }
    if (repeatable !== undefined && typeof repeatable !== 'boolean') problems.push(`${where} (${id}): repeatable must be a boolean`);
    if (label !== undefined && label !== 'KH' && label !== 'NPP') problems.push(`${where} (${id}): label must be 'KH' or 'NPP'`);
    seen.add(id);
    let quick: string[] | undefined;
    if (quickNotes !== undefined) {
      if (!Array.isArray(quickNotes)) problems.push(`${where} (${id}): quickNotes must be a list of strings`);
      else {
        quick = (quickNotes as unknown[]).filter(isNonEmptyString);
        if (quick.length !== quickNotes.length) problems.push(`${where} (${id}): quickNotes entries must be non-empty strings`);
        if (quick.length === 0) quick = undefined;
      }
    }
    const def = {
      id,
      name,
      xp,
      repeatable: repeatable === true,
      ...(quick === undefined ? {} : { quickNotes: quick }),
      ...(quick !== undefined && isNonEmptyString(quickNotesPrompt) ? { quickNotesPrompt } : {}),
      ...(quick !== undefined && quickNotesMulti === true ? { quickNotesMulti: true } : {}),
    };
    tasks.push(label === 'KH' || label === 'NPP' ? { ...def, label } : def);
  });
  return { tasks, problems };
}

/**
 * Validates raw `amwayCodeDigits` (`{min, max}` positive integers, min <= max).
 * Never throws; an invalid value falls back to the default bounds and is reported.
 */
export function parseAmwayCodeDigits(raw: unknown): { amwayCodeDigits: AmwayCodeDigits; problems: readonly string[] } {
  if (isRecord(raw) && isPositiveInteger(raw.min) && isPositiveInteger(raw.max) && raw.min <= raw.max) {
    return { amwayCodeDigits: { min: raw.min, max: raw.max }, problems: [] };
  }
  return {
    amwayCodeDigits: FALLBACK_AMWAY_DIGITS,
    problems: ['amwayCodeDigits: expected {min, max} positive integers with min <= max, using fallback'],
  };
}

/**
 * Validates raw `duplicateNameMaxDistance` (integer >= 0; 0 = exact name only). Never throws; an
 * invalid value falls back to 1 and is reported.
 */
export function parseDuplicateNameMaxDistance(raw: unknown): { duplicateNameMaxDistance: number; problems: readonly string[] } {
  if (typeof raw === 'number' && Number.isInteger(raw) && raw >= 0) return { duplicateNameMaxDistance: raw, problems: [] };
  return {
    duplicateNameMaxDistance: FALLBACK_NAME_DISTANCE,
    problems: ['duplicateNameMaxDistance: expected an integer >= 0, using fallback'],
  };
}

/**
 * Validates raw `activityBackdateDays` (integer 0-30, or `null` for no limit: 2026-11-26, so
 * people can fill in their past history) and `activityNoteMaxLength` (integer 50-2000); an
 * out-of-range value falls back to the default and is reported.
 *
 * @example
 * parseActivityLimits(7, 500); // { activityBackdateDays: 7, activityNoteMaxLength: 500, problems: [] }
 */
export function parseActivityLimits(
  rawDays: unknown,
  rawLength: unknown,
): { activityBackdateDays: number; activityNoteMaxLength: number; problems: readonly string[] } {
  const problems: string[] = [];
  let days = FALLBACK_BACKDATE_DAYS;
  if (rawDays === null) days = Infinity;
  else if (typeof rawDays === 'number' && Number.isInteger(rawDays) && rawDays >= 0 && rawDays <= 30) days = rawDays;
  else problems.push('activityBackdateDays: expected an integer 0-30, using fallback');
  let length = FALLBACK_NOTE_MAX_LENGTH;
  if (typeof rawLength === 'number' && Number.isInteger(rawLength) && rawLength >= 50 && rawLength <= 2000) length = rawLength;
  else problems.push('activityNoteMaxLength: expected an integer 50-2000, using fallback');
  return { activityBackdateDays: days, activityNoteMaxLength: length, problems };
}

/** Safe default when `countryCodes` is unusable. */
const FALLBACK_COUNTRY_CODES: readonly CountryCodeDef[] = [{ code: '+84', name: 'Việt Nam' }];

/**
 * Validates raw `countryCodes` (array of `{code: '+NN', name}`; first is the
 * default). Never throws; invalid items are skipped and reported; an unusable
 * list falls back to a single Vietnam entry.
 *
 * @example
 * const { countryCodes } = parseCountryCodes(gameConfig.countryCodes);
 */
export function parseCountryCodes(raw: unknown): { countryCodes: readonly CountryCodeDef[]; problems: readonly string[] } {
  const problems: string[] = [];
  if (!Array.isArray(raw)) return { countryCodes: FALLBACK_COUNTRY_CODES, problems: ['countryCodes: expected an array'] };
  const out: CountryCodeDef[] = [];
  const seen = new Set<string>();
  (raw as unknown[]).forEach((item, index) => {
    const where = `countryCodes[${index}]`;
    if (!isRecord(item) || typeof item.code !== 'string' || !/^\+\d{1,4}$/.test(item.code) || !isNonEmptyString(item.name)) {
      problems.push(`${where}: needs code like "+84" and a non-empty name`);
      return;
    }
    if (seen.has(item.code)) {
      problems.push(`${where} (${item.code}): duplicate code`);
      return;
    }
    seen.add(item.code);
    out.push({ code: item.code, name: item.name });
  });
  if (out.length === 0) {
    problems.push('countryCodes: no valid entry, using fallback');
    return { countryCodes: FALLBACK_COUNTRY_CODES, problems };
  }
  return { countryCodes: out, problems };
}

/**
 * Validates the raw `personStages` and `target30x30` values at the data
 * boundary. Never throws. An invalid stage list falls back to a single
 * starting stage; each invalid target falls back to an unreachable value.
 * Every fallback is reported in `problems`. `personTasks` / `countryCodes`
 * are validated too, but only when the key is present in `raw` (so callers
 * passing just the legacy keys get empty tasks and the fallback country, with
 * no extra problems); pass the whole game config to validate them.
 *
 * @example
 * const cfg = parsePeopleConfig(gameConfig);
 * if (cfg.problems.length > 0) console.warn(cfg.problems);
 */
export function parsePeopleConfig(raw: unknown): PeopleConfigResult {
  const problems: string[] = [];
  const source = isRecord(raw) ? raw : {};
  if (!isRecord(raw)) problems.push('people config: expected an object');
  const stages = parseStages(source.personStages, problems);
  const targets = parseTargets(source.target30x30, problems);
  let tasks: readonly PersonTaskDef[] = [];
  if ('personTasks' in source) {
    const r = parsePersonTasks(source.personTasks);
    tasks = r.tasks;
    problems.push(...r.problems);
  }
  let countryCodes = FALLBACK_COUNTRY_CODES;
  if ('countryCodes' in source) {
    const r = parseCountryCodes(source.countryCodes);
    countryCodes = r.countryCodes;
    problems.push(...r.problems);
  }
  let amwayCodeDigits = FALLBACK_AMWAY_DIGITS;
  if ('amwayCodeDigits' in source) {
    const r = parseAmwayCodeDigits(source.amwayCodeDigits);
    amwayCodeDigits = r.amwayCodeDigits;
    problems.push(...r.problems);
  }
  let duplicateNameMaxDistance = FALLBACK_NAME_DISTANCE;
  if ('duplicateNameMaxDistance' in source) {
    const r = parseDuplicateNameMaxDistance(source.duplicateNameMaxDistance);
    duplicateNameMaxDistance = r.duplicateNameMaxDistance;
    problems.push(...r.problems);
  }
  let activityBackdateDays = FALLBACK_BACKDATE_DAYS;
  let activityNoteMaxLength = FALLBACK_NOTE_MAX_LENGTH;
  if ('activityBackdateDays' in source || 'activityNoteMaxLength' in source) {
    const r = parseActivityLimits(source.activityBackdateDays, source.activityNoteMaxLength);
    activityBackdateDays = r.activityBackdateDays;
    activityNoteMaxLength = r.activityNoteMaxLength;
    problems.push(...r.problems);
  }
  return { stages, targets, tasks, countryCodes, amwayCodeDigits, duplicateNameMaxDistance, activityBackdateDays, activityNoteMaxLength, problems };
}

/** Ids of events that some other event compensates. */
function compensatedIds(events: readonly LogEvent[]): ReadonlySet<string> {
  const ids = new Set<string>();
  for (const e of events) {
    const target = e.payload.compensates;
    if (typeof target === 'string') ids.add(target);
  }
  return ids;
}

/**
 * Active events (not compensated, not themselves compensating) in
 * chronological order. Equal timestamps keep array order (stable sort).
 */
function activeEvents(events: readonly LogEvent[]): LogEvent[] {
  const compensated = compensatedIds(events);
  return events
    .filter((e) => !compensated.has(e.id) && typeof e.payload.compensates !== 'string')
    .sort((a, b) => (a.timestamp < b.timestamp ? -1 : a.timestamp > b.timestamp ? 1 : 0));
}

interface MutablePerson {
  personId: string;
  name: string;
  note: string;
  archived: boolean;
  stageId: string;
  stageXpAwarded: string[];
  label: PersonLabel | null;
  labelledAt: string | null;
  phone: PersonPhone | null;
  phones: PersonPhone[];
  absorbed: AbsorbedPerson[];
  addedBy: string[];
  owners: string[] | null;
  amwayCode: string | null;
  linkedUserId: string | null;
  done: Set<string>;
  lastContactAt: string;
  /** First KH closing (or legacy customer stage); where the label returns after a cancelled sponsorship. */
  khAt: string | null;
  birthday: PersonBirthday | null;
}

function readPhone(raw: unknown): PersonPhone | null | undefined {
  if (!isRecord(raw) || typeof raw.country !== 'string' || typeof raw.number !== 'string') return undefined;
  return raw.number === '' ? null : { country: raw.country, number: raw.number };
}

/**
 * Normalizes an Amway code with the server's rule (`normalize_amway_code`): drops spaces, dots
 * and dashes; the rest must be `digits.min`-`digits.max` digits. Returns null when invalid.
 *
 * @example
 * normalizeAmwayCode('1234 567-89', { min: 4, max: 15 }); // '123456789'
 */
export function normalizeAmwayCode(input: string, digits: AmwayCodeDigits): string | null {
  const compact = input.replace(/[\s.\-]/g, '');
  return /^[0-9]+$/.test(compact) && compact.length >= digits.min && compact.length <= digits.max ? compact : null;
}

/**
 * Validates the optional Amway code typed in a form. An empty (or blank) input is valid and
 * yields `code: null` (no code / clear); otherwise see {@link normalizeAmwayCode}.
 *
 * @example
 * validateAmwayCode('12', config); // { ok: false }
 */
export function validateAmwayCode(input: string, config: PeopleConfig): AmwayCodeValidation {
  if (input.trim() === '') return { ok: true, code: null };
  const code = normalizeAmwayCode(input, config.amwayCodeDigits ?? FALLBACK_AMWAY_DIGITS);
  return code === null ? { ok: false } : { ok: true, code };
}

/**
 * Comparison key of a phone: calling code plus the digits without leading zeros (the national
 * trunk "0"), so "+84 0912345678" and "+84 912345678" are the same number.
 */
export function phoneKey(phone: PersonPhone): string {
  return `${phone.country}${phone.number.replace(/^0+/, '')}`;
}

/** `person_updated.owners` (story 066): 1 to 5 distinct non-empty account ids, else null. */
function readOwners(raw: unknown): string[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 5) return null;
  const ids = raw.filter((x): x is string => typeof x === 'string' && x.trim() !== '').map((x) => x.trim());
  return ids.length === raw.length ? [...new Set(ids)] : null;
}

/** Order-independent key of a pair of person ids. */
export function pairKey(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

/** A merge that took effect (see {@link deriveMerges}); ids are the group roots at that moment. */
export interface EffectiveMerge {
  /** Id of the `person_merged` event. */
  readonly eventId: string;
  /** Surviving contact: the one added earlier. */
  readonly keepId: string;
  /** Contact that disappears into `keepId`. */
  readonly mergedId: string;
  readonly timestamp: string;
  /** Raw code chosen in the event (only meaningful when the two sides had different codes). */
  readonly amwayCode?: string;
}

/** Result of {@link deriveMerges}. */
export interface MergeResolution {
  /** Merges that took effect, in chronological order. */
  readonly merges: readonly EffectiveMerge[];
  /** Every merged-away person id -> its final keeper id (persons that are not merged away are absent). */
  readonly rootOf: ReadonlyMap<string, string>;
}

function readPair(raw: unknown): [string, string] | null {
  return Array.isArray(raw) && raw.length === 2 && typeof raw[0] === 'string' && typeof raw[1] === 'string' && raw[0] !== raw[1]
    ? [raw[0], raw[1]]
    : null;
}

/**
 * Resolves `person_merged` / `person_not_duplicate` events (crm.md rules 21-22). Pure, read-time only;
 * nothing is rewritten. A merge takes effect unless:
 * - it is compensated (the split);
 * - a `person_not_duplicate` for the same pair is LATER (timestamp) than the latest merge of that pair;
 * - it names an unknown person, or both ids already share a keeper (so the same merge twice, or two
 *   members merging the same pair offline, equals one merge, and there are no cycles);
 * - it would join two DIFFERENT linked accounts (`linkedUserId`).
 * The keeper is always the contact added earlier (whatever direction the payload says); merging into
 * an already merged person resolves to its final keeper (chains).
 *
 * @example
 * const { rootOf } = deriveMerges(events);
 * const finalId = rootOf.get(personId) ?? personId;
 */
export function deriveMerges(events: readonly LogEvent[]): MergeResolution {
  const active = activeEvents(events);
  const order = new Map<string, number>();
  const linked = new Map<string, string>();
  const notDuplicateAt = new Map<string, string>();
  const latestMergeAt = new Map<string, string>();
  const candidates: LogEvent[] = [];
  for (const e of active) {
    const p = e.payload;
    if (e.type === 'person_added') {
      if (typeof p.personId === 'string' && isNonEmptyString(p.name) && !order.has(p.personId)) order.set(p.personId, order.size);
    } else if (e.type === 'person_updated') {
      if (typeof p.personId === 'string' && isNonEmptyString(p.linkedUserId)) linked.set(p.personId, p.linkedUserId.trim());
    } else if (e.type === 'person_not_duplicate') {
      const ids = readPair(p.personIds);
      if (ids !== null) notDuplicateAt.set(pairKey(ids[0], ids[1]), e.timestamp);
    } else if (e.type === 'person_merged') {
      if (typeof p.keepId === 'string' && typeof p.mergedId === 'string' && p.keepId !== p.mergedId) {
        candidates.push(e);
        latestMergeAt.set(pairKey(p.keepId, p.mergedId), e.timestamp);
      }
    }
  }
  const parent = new Map<string, string>();
  const find = (id: string): string => {
    let root = id;
    for (let next = parent.get(root); next !== undefined; next = parent.get(root)) root = next;
    return root;
  };
  const groupLinked = new Map<string, string | null>();
  const linkedOf = (root: string): string | null => groupLinked.get(root) ?? linked.get(root) ?? null;
  const merges: EffectiveMerge[] = [];
  for (const e of candidates) {
    const keepId = e.payload.keepId as string;
    const mergedId = e.payload.mergedId as string;
    if (!order.has(keepId) || !order.has(mergedId)) continue;
    const undoneAt = notDuplicateAt.get(pairKey(keepId, mergedId));
    if (undoneAt !== undefined && undoneAt > (latestMergeAt.get(pairKey(keepId, mergedId)) ?? '')) continue;
    const ra = find(keepId);
    const rb = find(mergedId);
    if (ra === rb) continue;
    const la = linkedOf(ra);
    const lb = linkedOf(rb);
    if (la !== null && lb !== null && la !== lb) continue;
    const keepFirst = (order.get(ra) ?? 0) < (order.get(rb) ?? 0);
    const keep = keepFirst ? ra : rb;
    const gone = keepFirst ? rb : ra;
    parent.set(gone, keep);
    groupLinked.set(keep, la ?? lb);
    const code = e.payload.amwayCode;
    merges.push({ eventId: e.id, keepId: keep, mergedId: gone, timestamp: e.timestamp, ...(typeof code === 'string' ? { amwayCode: code } : {}) });
  }
  const rootOf = new Map<string, string>();
  for (const id of parent.keys()) rootOf.set(id, find(id));
  return { merges, rootOf };
}

/** Folds the profile of a merged-away contact into its keeper at the moment of the merge. */
function foldMerged(
  keep: MutablePerson | undefined,
  gone: MutablePerson | undefined,
  merge: EffectiveMerge,
  readCode: (raw: unknown) => string | null | undefined,
): void {
  if (keep === undefined || gone === undefined) return;
  if (gone.note.trim() !== '' && !keep.note.includes(gone.note)) {
    keep.note = keep.note.trim() === '' ? gone.note : `${keep.note}\n\n${gone.note}`;
  }
  for (const phone of [gone.phone, ...gone.phones]) {
    if (phone === null) continue;
    if (keep.phone === null) keep.phone = phone;
    else if (phoneKey(keep.phone) !== phoneKey(phone) && !keep.phones.some((x) => phoneKey(x) === phoneKey(phone))) keep.phones.push(phone);
  }
  if (keep.birthday === null) keep.birthday = gone.birthday;
  if (keep.amwayCode === null) keep.amwayCode = gone.amwayCode;
  else if (gone.amwayCode !== null && gone.amwayCode !== keep.amwayCode) {
    keep.amwayCode = (merge.amwayCode === undefined ? undefined : readCode(merge.amwayCode)) ?? keep.amwayCode;
  }
  keep.linkedUserId = keep.linkedUserId ?? gone.linkedUserId;
  keep.absorbed.push({ personId: gone.personId, name: gone.name, mergeEventId: merge.eventId }, ...gone.absorbed);
  for (const id of gone.addedBy) if (!keep.addedBy.includes(id)) keep.addedBy.push(id);
}

/**
 * Applies a `person_updated` written for a contact that is already merged into `keep`: a new phone
 * is added as another phone, a note is appended, and the code and account link are filled only when
 * the keeper has none. The name is left as the keeper's.
 */
function applyLateUpdate(
  keep: MutablePerson,
  p: Readonly<Record<string, unknown>>,
  readCode: (raw: unknown) => string | null | undefined,
): void {
  const phone = readPhone(p.phone);
  if (phone != null) {
    if (keep.phone === null) keep.phone = phone;
    else if (phoneKey(keep.phone) !== phoneKey(phone) && !keep.phones.some((x) => phoneKey(x) === phoneKey(phone))) keep.phones.push(phone);
  }
  if (typeof p.note === 'string' && p.note.trim() !== '' && !keep.note.includes(p.note)) {
    keep.note = keep.note.trim() === '' ? p.note : `${keep.note}\n\n${p.note}`;
  }
  const code = readCode(p.amwayCode);
  if (code != null && keep.amwayCode === null) keep.amwayCode = code;
  if (isNonEmptyString(p.linkedUserId) && keep.linkedUserId === null) keep.linkedUserId = p.linkedUserId.trim();
  const birthday = readBirthday(p.birthday);
  if (birthday != null && keep.birthday === null) keep.birthday = birthday;
}

function setLabel(person: MutablePerson, next: PersonLabel | null, timestamp: string): void {
  if (next === person.label) return;
  person.label = next;
  person.labelledAt = next === null ? null : timestamp;
}

/**
 * Builds the people list from the event log (order of first `person_added`).
 *
 * - Amway code: latest valid `amwayCode` wins ('' clears; an invalid one is ignored). Label
 *   changes never touch it.
 * - `linkedUserId` (story 024): latest non-empty string on a `person_updated` wins; anything else
 *   is ignored; null when never set. Label and archive changes never touch it.
 * - Name, note, phone: latest `person_updated` wins. Lưu trữ was removed (story 043): old
 *   `person_archived` / `person_restored` events are ignored, so `archived` is always false.
 * - Stage (legacy): `to` of the latest non-compensated `person_stage_changed`.
 * - Label: iterate active events in log order. Legacy stage `customer` -> KH,
 *   `downline` -> NPP, any other known stage -> none. An `activity_logged`
 *   with a string `taskId` whose config task has label KH sets KH (unless already KH/NPP);
 *   label NPP sets NPP, which never reverts to KH. Repeating a closing keeps the label and its
 *   date: `labelledAt`/`nppAt` stay at the FIRST non-compensated closing of that label (crm
 *   rule 4, 2026-11-22). Undoing a closing drops it from the log, so label and date are
 *   recomputed from the remaining ones. Legacy `new_customer` without `taskId` gives no label.
 * - Done tasks: activities owned by the person (honouring `activity_reassigned`)
 *   by `taskId` (or legacy `demo`/`opp`), plus legacy stages that earned XP.
 * - Merges (story 026, see {@link deriveMerges}): a merged-away person is not listed; its activities
 *   and stage changes count for the keeper (so label NPP > KH > none and done tasks combine); at the
 *   moment of the merge its note is appended (blank line), its phone goes to `phones` when different
 *   (primary stays the keeper's), codes follow the merge event when different, `linkedUserId` is kept.
 *   XP is never touched: both sides' XP stays in the log.
 * - Compensated events are excluded; events for unknown personIds, invalid
 *   payloads and stage ids not in the config are ignored (never throws).
 *
 * @example
 * const people = derivePeople(events, config);
 * const active = people.filter((p) => !p.archived);
 */
export function derivePeople(events: readonly LogEvent[], config: PeopleConfig): Person[] {
  const startStage = config.stages[0]?.id ?? '';
  const stageIds = new Set(config.stages.map((s) => s.id));
  const tasks = config.tasks ?? [];
  const digits = config.amwayCodeDigits ?? FALLBACK_AMWAY_DIGITS;
  const readCode = (raw: unknown): string | null | undefined =>
    typeof raw !== 'string' ? undefined : raw.trim() === '' ? null : (normalizeAmwayCode(raw, digits) ?? undefined);
  const owners = deriveActivityOwners(events);
  const { merges, rootOf } = deriveMerges(events);
  const mergeById = new Map(merges.map((m) => [m.eventId, m]));
  const people = new Map<string, MutablePerson>();
  /** Contacts already folded into a keeper at this point of the log. */
  const folded = new Set<string>();

  for (const e of activeEvents(events)) {
    const p = e.payload;
    if (e.type === 'person_merged') {
      const merge = mergeById.get(e.id);
      if (merge !== undefined && people.has(merge.keepId) && people.has(merge.mergedId)) {
        foldMerged(people.get(merge.keepId), people.get(merge.mergedId), merge, readCode);
        folded.add(merge.mergedId);
      }
      continue;
    }
    if (e.type === 'activity_logged') {
      const owner = owners.get(e.id);
      const person = typeof owner === 'string' ? people.get(owner) : undefined;
      if (person === undefined) continue;
      const activityType = typeof p.activityType === 'string' ? p.activityType : '';
      if (activityType !== ADD_NAME_ACTIVITY) person.lastContactAt = e.timestamp;
      if (typeof p.taskId === 'string') {
        person.done.add(p.taskId);
        const label = tasks.find((t) => t.id === p.taskId)?.label;
        // setLabel is a no-op when the label is unchanged, so a repeated closing keeps the first date.
        if (label === 'KH' && person.khAt === null) person.khAt = e.timestamp;
        if (label === 'KH' && person.label === null) setLabel(person, 'KH', e.timestamp);
        else if (label === 'NPP' && person.label !== 'NPP') setLabel(person, 'NPP', e.timestamp);
      } else if (LEGACY_ACTIVITY_TASKS.has(activityType)) {
        person.done.add(activityType);
      }
      continue;
    }
    const personId = p.personId;
    if (typeof personId !== 'string') continue;
    if (e.type === 'person_added') {
      if (people.has(personId) || !isNonEmptyString(p.name)) continue;
      people.set(personId, {
        personId,
        name: p.name.trim(),
        note: typeof p.note === 'string' ? p.note : '',
        archived: false,
        stageId: startStage,
        stageXpAwarded: [],
        label: null,
        labelledAt: null,
        phone: readPhone(p.phone) ?? null,
        phones: [],
        absorbed: [],
        addedBy: [e.userId],
        owners: null,
        amwayCode: readCode(p.amwayCode) ?? null,
        linkedUserId: null,
        done: new Set(),
        lastContactAt: e.timestamp,
        khAt: null,
        birthday: readBirthday(p.birthday) ?? null,
      });
      continue;
    }
    // An edit made to a contact after it was merged (typically by a device that had not seen the
    // merge yet) goes to the contact that kept it, so it is not lost with the merged one.
    if (folded.has(personId)) {
      const keeper = people.get(rootOf.get(personId) ?? personId);
      if (e.type === 'person_updated' && keeper !== undefined) applyLateUpdate(keeper, p, readCode);
      continue;
    }
    if (e.type === 'sponsorship_cancelled') {
      // Huỷ bảo trợ (story 040): an NPP goes back to KH (first KH date) or to no label, and the
      // NPP tasks can be done again. XP is untouched; a cancel for someone not NPP is ignored.
      const target = people.get(rootOf.get(personId) ?? personId);
      if (target === undefined || target.label !== 'NPP') continue;
      target.label = target.khAt === null ? null : 'KH';
      target.labelledAt = target.khAt;
      for (const t of tasks) if (t.label === 'NPP') target.done.delete(t.id);
      continue;
    }
    const person = people.get(personId);
    if (person === undefined) continue;
    if (e.type === 'person_updated') {
      if (isNonEmptyString(p.name)) person.name = p.name.trim();
      if (typeof p.note === 'string') person.note = p.note;
      const phone = readPhone(p.phone);
      if (phone !== undefined) person.phone = phone;
      const code = readCode(p.amwayCode);
      if (code !== undefined) person.amwayCode = code;
      if (isNonEmptyString(p.linkedUserId)) person.linkedUserId = p.linkedUserId.trim();
      const owners = readOwners(p.owners);
      if (owners !== null) person.owners = owners;
      const birthday = readBirthday(p.birthday);
      if (birthday !== undefined) person.birthday = birthday;
    } else if (e.type === 'person_stage_changed') {
      const to = p.to;
      const target = people.get(rootOf.get(personId) ?? personId);
      if (target === undefined || typeof to !== 'string' || !stageIds.has(to)) continue;
      target.stageId = to;
      target.lastContactAt = e.timestamp;
      const earned = typeof p.xp === 'number' && p.xp > 0;
      if (earned && !target.stageXpAwarded.includes(to)) target.stageXpAwarded.push(to);
      const doneTask = LEGACY_STAGE_TASKS[to];
      if (earned && doneTask !== undefined) target.done.add(doneTask);
      if (to === CUSTOMER_STAGE_ID && target.khAt === null) target.khAt = e.timestamp;
      setLabel(target, to === CUSTOMER_STAGE_ID ? 'KH' : to === F1_STAGE_ID ? 'NPP' : null, e.timestamp);
    }
  }
  return [...people.values()].filter((m) => !rootOf.has(m.personId)).map((m) => ({
    personId: m.personId,
    name: m.name,
    note: m.note,
    archived: m.archived,
    stageId: m.stageId,
    stageXpAwarded: m.stageXpAwarded,
    label: m.label,
    phone: m.phone,
    phones: m.phones,
    absorbed: m.absorbed,
    amwayCode: m.amwayCode,
    linkedUserId: m.linkedUserId,
    doneTaskIds: [...m.done],
    labelledAt: m.labelledAt,
    lastContactAt: m.lastContactAt,
    nppAt: m.label === 'NPP' ? m.labelledAt : null,
    addedBy: m.addedBy,
    ...(m.owners === null ? {} : { owners: m.owners }),
    birthday: m.birthday,
  }));
}

/**
 * Tasks a person can do, in config order: every task always stays (done ones too,
 * crm rule 4, 2026-11-22); archived people have none.
 *
 * @example
 * pendingTasks(person, config).map((t) => t.name);
 */
export function pendingTasks(person: Person, config: PeopleConfig): PersonTaskDef[] {
  if (person.archived) return [];
  return [...(config.tasks ?? [])];
}

/**
 * Builds the single `activity_logged` event that completes a task:
 * `{activityType: taskId, taskId, xp, personId}` with xp from the config.
 * Rejects (no event) an archived person, an unknown task and a `repeatable: false` task that
 * is already done (a non-compensated completion, i.e. in `doneTaskIds`; only Chốt NPP since
 * 2026-11-23). Every repeatable task is accepted again with full XP (crm rule 4). `timestamp` is passed through so callers own the clock.
 * `note` is written as `payload.note` (trimmed) only when non-empty.
 *
 * @example
 * const r = buildTaskCompletionEvent(person, 'demo', config, now.toISOString());
 * if (r.ok) await store.append(r.event);
 */
export function buildTaskCompletionEvent(
  person: Person,
  taskId: string,
  config: PeopleConfig,
  timestamp?: string,
  note?: string,
): TaskCompletionResult {
  if (person.archived) return { ok: false, reason: 'archived' };
  const task = (config.tasks ?? []).find((t) => t.id === taskId);
  if (task === undefined) return { ok: false, reason: 'unknown_task' };
  if (!task.repeatable && (person.doneTaskIds ?? []).includes(task.id)) return { ok: false, reason: 'already_done' };
  const trimmedNote = note?.trim() ?? '';
  const payload: Record<string, unknown> = { activityType: task.id, taskId: task.id, xp: task.xp, personId: person.personId };
  if (trimmedNote !== '') payload.note = trimmedNote;
  const event: NewEvent = timestamp === undefined ? { type: 'activity_logged', payload } : { type: 'activity_logged', payload, timestamp };
  return { ok: true, xp: task.xp, event };
}

/** Result of {@link buildSponsorshipCancelEvent}. */
export type SponsorshipCancelResult = { readonly ok: true; readonly event: NewEvent } | { readonly ok: false; readonly reason: 'not_npp' };

/**
 * Builds the "Huỷ bảo trợ" event (story 040) for a person labelled NPP: `sponsorship_cancelled`
 * `{ personId, note? }` at `timestamp`. It carries no XP and is not an activity. Pure.
 *
 * @example
 * const r = buildSponsorshipCancelEvent(person, new Date().toISOString(), 'không hoạt động');
 * if (r.ok) await store.append(r.event);
 */
export function buildSponsorshipCancelEvent(person: Person, timestamp: string, note = ''): SponsorshipCancelResult {
  if (person.label !== 'NPP') return { ok: false, reason: 'not_npp' };
  const trimmed = note.trim();
  const payload: Record<string, unknown> = { personId: person.personId };
  if (trimmed !== '') payload.note = trimmed;
  return { ok: true, event: { type: 'sponsorship_cancelled', timestamp, payload } };
}

/** Result of {@link validateActivityTime}. */
export type ActivityTimeCheck = 'ok' | 'future' | 'too_old' | 'invalid';

const MS_PER_DAY = 86_400_000;

/**
 * Checks the instant chosen for an activity: `invalid` when it is not a real
 * date, `future` when after `now`, `too_old` when more than `backdateDays`
 * days before `now` (exactly `backdateDays` days back is still `ok`). Pure.
 *
 * @example
 * validateActivityTime(new Date('2026-11-14T10:00:00Z'), new Date('2026-11-21T10:00:00Z'), 7); // 'ok'
 */
export function validateActivityTime(chosen: Date, now: Date, backdateDays: number): ActivityTimeCheck {
  const t = chosen.getTime();
  const n = now.getTime();
  if (Number.isNaN(t) || Number.isNaN(n)) return 'invalid';
  if (t > n) return 'future';
  if (n - t > backdateDays * MS_PER_DAY) return 'too_old';
  return 'ok';
}

/**
 * Customers ordered by `lastContactAt`, oldest first (longest without contact
 * first). Returns a new array; does not filter.
 *
 * @example
 * const list = sortCustomersByLastContact(people.filter((p) => p.label === 'KH'));
 */
export function sortCustomersByLastContact(people: readonly Person[]): Person[] {
  return [...people].sort((a, b) => cmp(a.lastContactAt ?? '', b.lastContactAt ?? ''));
}

/**
 * NPP ordered by `nppAt`, newest first. Returns a new array; does not filter.
 *
 * @example
 * const list = sortNppByDate(people.filter((p) => p.label === 'NPP'));
 */
export function sortNppByDate(people: readonly Person[]): Person[] {
  return [...people].sort((a, b) => cmp(b.nppAt ?? '', a.nppAt ?? ''));
}

function cmp(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * Validates a phone: the country must be in `config.countryCodes`, spaces are
 * stripped, only digits remain, 6-15 digits. An empty number is valid and
 * yields `phone: null` (no phone).
 *
 * @example
 * validatePhone('+84', '912 345 678', config); // { ok: true, phone: { country: '+84', number: '912345678' } }
 */
export function validatePhone(country: string, number: string, config: PeopleConfig): PhoneValidation {
  if (!(config.countryCodes ?? []).some((c) => c.code === country)) return { ok: false, reason: 'unknown_country' };
  const typed = number.replace(/\s+/g, '');
  if (typed === '') return { ok: true, phone: null };
  if (!/^[0-9]+$/.test(typed)) return { ok: false, reason: 'not_digits' };
  // Story 054: one way to write a Vietnamese number: +84 and 9 digits, no trunk 0.
  const digits = country === VN_COUNTRY ? typed.replace(/^0/, '') : typed;
  if (country === VN_COUNTRY) return VN_MOBILE.test(digits) ? { ok: true, phone: { country, number: digits } } : { ok: false, reason: 'bad_vn' };
  if (digits.length < PHONE_MIN_DIGITS || digits.length > PHONE_MAX_DIGITS) return { ok: false, reason: 'bad_length' };
  return { ok: true, phone: { country, number: digits } };
}

/** Calling code whose numbers follow the Vietnamese mobile rule (story 054). */
export const VN_COUNTRY = '+84';
/** A Vietnamese mobile number after +84: 9 digits starting with 3, 5, 7, 8 or 9. */
const VN_MOBILE = /^[35789][0-9]{8}$/;

/** True for an E.164 Vietnamese mobile number (`+84` + 9 digits starting with 3, 5, 7, 8, 9). */
export function isVnMobileE164(e164: string): boolean {
  return e164.startsWith(VN_COUNTRY) && VN_MOBILE.test(e164.slice(VN_COUNTRY.length));
}

/** National digits as stored: +84 numbers lose a leading trunk 0 (old entries may have one). */
function nationalDigits(country: string, number: string): string {
  const digits = number.replace(/\s+/g, '');
  return country === VN_COUNTRY ? digits.replace(/^0/, '') : digits;
}

/** "912 345 678" for 9 Vietnamese digits, else the digits unchanged. */
function groupVn(digits: string): string {
  return /^[0-9]{9}$/.test(digits) ? `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}` : digits;
}

/**
 * How a phone is written everywhere (story 054): "+84 912 345 678" (no trunk 0, also for old
 * entries stored with one); other countries "+1 4155550100". Pure.
 */
export function formatPhoneParts(country: string, number: string): string {
  const digits = nationalDigits(country, number);
  return `${country} ${country === VN_COUNTRY ? groupVn(digits) : digits}`;
}

/** An account phone (E.164, e.g. "+84912345678") written as {@link formatPhoneParts} does. */
export function formatE164(e164: string): string {
  return e164.startsWith(VN_COUNTRY) && /^[0-9]{9}$/.test(e164.slice(VN_COUNTRY.length)) ? formatPhoneParts(VN_COUNTRY, e164.slice(VN_COUNTRY.length)) : e164;
}

/** The number box after it loses focus: +84 drops the trunk 0 and groups 9 digits; others unchanged. */
export function tidyNationalNumber(country: string, number: string): string {
  if (country !== VN_COUNTRY || !/^[0-9\s]*$/.test(number)) return number;
  return groupVn(nationalDigits(country, number));
}

/**
 * Decides the XP of moving `person` to `toStageId`: the stage's XP only when
 * it is the stage immediately after the current one AND the person has not
 * already earned XP for it; otherwise 0 (backward, skipping, same stage, repeat).
 * An unknown target stage is rejected.
 *
 * @example
 * planStageChange(person, 'contacted', config); // { ok: true, xp: <contacted xp> } first time
 */
export function planStageChange(person: Person, toStageId: string, config: PeopleConfig): StageChangePlan {
  const toIndex = config.stages.findIndex((s) => s.id === toStageId);
  const target = config.stages[toIndex];
  if (target === undefined) return { ok: false, reason: 'unknown_stage' };
  const fromIndex = config.stages.findIndex((s) => s.id === person.stageId);
  const isNext = fromIndex >= 0 && toIndex === fromIndex + 1;
  const alreadyEarned = person.stageXpAwarded.includes(toStageId);
  return { ok: true, xp: isNext && !alreadyEarned ? target.xp : 0 };
}

/**
 * Builds the `person_stage_changed` event for a move, with the XP decided by
 * {@link planStageChange}, or a rejection (no event) for an unknown stage.
 * `timestamp` is passed through so callers own the clock.
 *
 * @example
 * const r = buildStageChangeEvent(person, 'contacted', config, now.toISOString());
 * if (r.ok) await store.append(r.event);
 */
export function buildStageChangeEvent(
  person: Person,
  toStageId: string,
  config: PeopleConfig,
  timestamp?: string,
): StageChangeResult {
  const plan = planStageChange(person, toStageId, config);
  if (!plan.ok) return plan;
  const payload = { personId: person.personId, from: person.stageId, to: toStageId, xp: plan.xp };
  const event: NewEvent =
    timestamp === undefined ? { type: 'person_stage_changed', payload } : { type: 'person_stage_changed', payload, timestamp };
  return { ok: true, xp: plan.xp, event };
}

/**
 * Validates a person name: trims it and rejects empty or whitespace-only input.
 *
 * @example
 * validatePersonName('  Lan '); // { ok: true, name: 'Lan' }
 */
export function validatePersonName(name: string): NameValidation {
  const trimmed = name.trim();
  return trimmed === '' ? { ok: false, reason: 'empty' } : { ok: true, name: trimmed };
}

function nameKey(name: string): string {
  return name.trim().normalize('NFC').toLowerCase();
}

/**
 * Finds non-archived people whose name equals `name` (trimmed, case-insensitive).
 * Duplicates are allowed; this only drives a warning. Pass `excludePersonId`
 * when renaming so a person does not match themselves.
 *
 * @example
 * findDuplicateNames(people, 'lan').duplicate; // true when "Lan" exists
 */
export function findDuplicateNames(people: readonly Person[], name: string, excludePersonId?: string): DuplicateNameResult {
  const key = nameKey(name);
  const matches = people.filter((p) => !p.archived && p.personId !== excludePersonId && nameKey(p.name) === key);
  return { duplicate: matches.length > 0, matches };
}

/**
 * Owner of every non-compensated `activity_logged` event: activityId ->
 * personId, or null when none. `payload.personId` is overridden by the latest
 * non-compensated `activity_reassigned`. An owner without a `person_added`
 * resolves to {@link UNKNOWN_PERSON_ID}. An owner merged into another person resolves to
 * the final keeper (story 026). Reassignment carries no XP.
 *
 * @example
 * const owners = deriveActivityOwners(events);
 * const owner = owners.get(activityEvent.id) ?? null;
 */
export function deriveActivityOwners(events: readonly LogEvent[]): ReadonlyMap<string, string | null> {
  const active = activeEvents(events);
  const known = new Set<string>();
  const raw = new Map<string, string | null>();
  for (const e of active) {
    if (e.type === 'person_added' && typeof e.payload.personId === 'string') known.add(e.payload.personId);
    if (e.type === 'activity_logged') {
      raw.set(e.id, typeof e.payload.personId === 'string' ? e.payload.personId : null);
    }
  }
  for (const e of active) {
    if (e.type !== 'activity_reassigned') continue;
    const { activityId, personId } = e.payload;
    if (typeof activityId === 'string' && typeof personId === 'string' && raw.has(activityId)) raw.set(activityId, personId);
  }
  const { rootOf } = deriveMerges(events);
  const owners = new Map<string, string | null>();
  for (const [activityId, personId] of raw) {
    owners.set(activityId, personId === null ? null : known.has(personId) ? (rootOf.get(personId) ?? personId) : UNKNOWN_PERSON_ID);
  }
  return owners;
}

/**
 * 30x30 counts over non-archived people: customers (label KH), f1 (label
 * NPP), contacts (everyone). Thresholds come from `target30x30`.
 *
 * @example
 * const stats = computePeopleStats(people, config);
 * if (stats.achieved) celebrate();
 */
export function computePeopleStats(people: readonly Person[], config: PeopleConfig): PeopleStats {
  const active = people.filter((p) => !p.archived);
  const customers = active.filter((p) => p.label === 'KH').length;
  const f1 = active.filter((p) => p.label === 'NPP').length;
  const contacts = active.length;
  return {
    customers,
    f1,
    contacts,
    achieved: customers >= config.targets.customersTarget && f1 >= config.targets.f1Target,
    contactsMet: contacts >= config.targets.contactsTarget,
  };
}
