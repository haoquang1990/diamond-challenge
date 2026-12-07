import type { ReactNode } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { HouseholdMember } from '../../data/contact-sync';
import type { EventStore, LogEvent } from '../../data/event-store';
import { otherMemberIds } from '../../domain/progress';
import { pendingDuplicates } from '../../domain/duplicates';
import { daysUntilBirthday, localDate } from '../../domain/birthday';
import type { PersonBirthday } from '../../domain/birthday';
import { deriveActivityOwners, derivePeople } from '../../domain/people';
import type { Person, PersonPhone } from '../../domain/people';
import { ACTIVITY_TYPES } from '../activity-types';
import type { ActivityType } from '../activity-types';
import { CONTACT_STALE_DAYS, PEOPLE_CONFIG } from '../people-config';
import {
  CONTACTS_FILTERS,
  CONTACT_SORTS,
  DEFAULT_CONTACT_SORT,
  NPP_ONLY_SORTS,
  calendarDaysSince,
  countContacts,
  readContactSort,
  sortContacts,
  newPersonExtras,
  pinPriority,
  readPriorityLevels,
  PRIORITY_FILTER,
  PRIORITY_LEVELS,
  duplicateCodeNames,
  filterContacts,
  findDuplicateCodes,
  historyAuthorLabel,
  listUnassignedActivities,
  searchPeopleByName,
  addedByDot,
  OWNER_FILTERS,
  spouseFor,
  codeChangeFor,
  filterByOwner,
  ownerChoice,
  readOwnerFilter,
} from '../people-helpers';
import type { ContactSort, ContactsFilter, OwnerChoice, OwnerFilter, PriorityLevel } from '../people-helpers';
import { STRINGS, contactDaysAria, contactSortAria, duplicateCodeWarning, duplicatesEntryLabel, f1RowAria, filterChipLabel, shortDateLabel, xpLabel } from '../strings';
import { useBackHandler } from '../use-back';
import { AddPersonForm, Dialog, LabelBadge, PersonDetail, PriorityBadge } from './person-form';
import type { HouseholdProgress } from '../group-helpers';

/** Props for {@link PeopleScreen}. */
export interface PeopleScreenProps {
  /** Account ids of household members persisted on the device (story 023); their events are not mine. */
  readonly memberIds?: ReadonlySet<string>;
  /** Event log everything is derived from (injected). */
  readonly eventStore: EventStore;
  /** Activity types, used for the add_name XP and legacy row names; defaults to game-config.json. */
  readonly activityTypes?: readonly ActivityType[];
  /** Filter chip selected on first render only (e.g. when opened from Bảng 30x30). */
  readonly initialFilter?: ContactsFilter;
  /** When provided, a "‹ Quay lại Bảng 30x30" control is shown at the top and calls this. */
  readonly onBack?: () => void;
  /** Household members (story 023), or null when the contact book is not synced: history then names no author. */
  readonly members?: ReadonlyMap<string, HouseholdMember> | null;
  /** Story 066: the signed-in account and the active members of its own household (for Phụ trách). */
  readonly accountId?: string | null;
  readonly householdMemberIds?: ReadonlySet<string> | null;
  /** Story 074: old → new Amway code of my F1 households whose code was replaced. */
  readonly codeChanges?: ReadonlyMap<string, string>;
  /** Person detail opened on first render (returning from the account screen, story 024). */
  readonly initialOpenId?: string | null;
  /** Opens the account screen for a person (story 024); absent when signed out or the build has no account feature. */
  readonly onCreateAccount?: (personId: string) => void;
  /** Bumped by the app when a sync pulled new events; the log is re-read. */
  readonly dataVersion?: number;
  /** Opens the "Kiểm tra liên hệ trùng" screen (story 026); the entry shows only when pairs are pending. */
  readonly onOpenDuplicates?: () => void;
  /** Extra section for an opened person (story 042: "Hộ F1" for an NPP contact); nothing when it returns null. */
  readonly renderPersonExtra?: (person: Person) => ReactNode;
  /** F1 household progress by Amway code (story 044); adds XP sorting and numbers to the NPP chip. */
  readonly nppProgress?: ReadonlyMap<string, HouseholdProgress>;
  /** The F1 account linked to a contact (story 059): name it set and login phone, null when unknown. */
  readonly linkedAccountFor?: (userId: string) => { readonly displayName: string | null; readonly phone: string | null } | null;
}

type LoadState =
  | { readonly kind: 'loading' }
  | { readonly kind: 'error' }
  | { readonly kind: 'ready'; readonly events: readonly LogEvent[] };

const NO_MEMBERS: ReadonlySet<string> = new Set();

/** No code changes known (story 074). */
const NO_CODE_CHANGES: ReadonlyMap<string, string> = new Map();

/** Id of the activity type that gives XP for adding a person. */
const ADD_NAME_ACTIVITY_ID = 'add_name';

/**
 * Tab "Làm" (the person list, merged with the old Danh bạ in story 015):
 * add form, name search, filter chips (Tất cả / Khách hàng / NPP; Lưu trữ removed in story 043)
 * over one derived list, person detail (where tasks are completed) and the section for
 * activities not yet linked to a person. The search narrows the rows of the active chip; chip counts stay
 * the per-filter totals and ignore the search. Re-reads the event log on
 * mount and after every write; keeps no copy of truth.
 */
export function PeopleScreen({ eventStore, activityTypes = ACTIVITY_TYPES, initialFilter = 'all', onBack, members = null, memberIds = NO_MEMBERS, dataVersion = 0, initialOpenId = null, onCreateAccount, onOpenDuplicates, renderPersonExtra, nppProgress, linkedAccountFor, accountId = null, householdMemberIds = null, codeChanges = NO_CODE_CHANGES }: PeopleScreenProps) {
  const [load, setLoad] = useState<LoadState>({ kind: 'loading' });
  const [openId, setOpenId] = useState<string | null>(initialOpenId);
  // Story 096: Back / edge swipe from a contact returns to the list.
  useBackHandler(openId !== null, () => setOpenId(null), STRINGS.tabPeople);
  const [addedXp, setAddedXp] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<ContactsFilter>(initialFilter);
  /** Story 052: the sort sheet is open. */
  const [sortOpen, setSortOpen] = useState(false);
  /** Story 066: the "Lọc danh sách" sheet is open. */
  const [filterOpen, setFilterOpen] = useState(false);
  /** null = automatic: open while the list is empty, collapsed once there are people. */
  const [showAdd, setShowAdd] = useState<boolean | null>(null);
  /** Name search text; kept while a person detail is open so the list returns as it was. */
  const [query, setQuery] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);

  const reload = useCallback(async (): Promise<void> => {
    try {
      setLoad({ kind: 'ready', events: await eventStore.list() });
    } catch (e) {
      console.error('[people] load failed', e);
      setLoad({ kind: 'error' });
    }
  }, [eventStore]);

  useEffect(() => {
    void reload();
  }, [reload, dataVersion]);

  if (load.kind === 'loading') {
    return (
      <main className="screen screen--tabbed">
        <p className="message" role="status">
          {STRINGS.loading}
        </p>
      </main>
    );
  }
  if (load.kind === 'error') {
    return (
      <main className="screen screen--tabbed">
        <p className="message message--error" role="alert">
          {STRINGS.peopleLoadError}
        </p>
        <button type="button" className="button button--primary" onClick={() => void reload()}>
          {STRINGS.retry}
        </button>
      </main>
    );
  }

  const { events } = load;
  const others = otherMemberIds(events, memberIds);
  // Stories 099–100: my priority level A/B/C of each contact (my own setting, synced with my account).
  const priority = readPriorityLevels(events, others);
  const today = localDate(new Date());
  const allPeople = derivePeople(events, PEOPLE_CONFIG);
  const people = allPeople.filter((p) => !p.archived);
  // Story 066 "Phụ trách": only with exactly one co-member whose id and mine are known.
  // The readable profiles (`memberIds`) include my F1 accounts, so the spouse comes from my household.
  const spouseId = accountId === null ? null : spouseFor(householdMemberIds, accountId);
  const owner = spouseId !== null && accountId !== null ? { meId: accountId, spouseId, spouseName: historyAuthorLabel(spouseId, others, members) ?? STRINGS.ownerSpouseFallback } : undefined;
  /** Who counts as "not me" for Phụ trách and the dots: my spouse only. */
  const ownerOthers: ReadonlySet<string> = owner === undefined ? NO_MEMBERS : new Set([owner.spouseId]);
  const opened = openId === null ? undefined : people.find((p) => p.personId === openId);

  if (opened !== undefined) {
    return (
      <PersonDetail
        key={opened.personId}
        eventStore={eventStore}
        person={opened}
        people={people}
        events={events}
        activityTypes={activityTypes}
        config={PEOPLE_CONFIG}
        authorLabel={(userId) => historyAuthorLabel(userId, others, members)}
        {...(onCreateAccount === undefined ? {} : { createAccount: { onOpen: () => onCreateAccount(opened.personId) } })}
        extra={renderPersonExtra?.(opened) ?? null}
        linkedAccount={opened.linkedUserId == null ? null : (linkedAccountFor?.(opened.linkedUserId) ?? null)}
        {...(owner === undefined ? {} : { owner: { ...owner, current: ownerChoice(opened, ownerOthers) } })}
        newCode={codeChangeFor(opened, codeChanges)}
        priority={priority.get(opened.personId) ?? null}
        onChanged={reload}
        onBack={() => setOpenId(null)}
      />
    );
  }

  const addOpen = showAdd ?? people.length === 0;
  const addNameType = activityTypes.find((t) => t.id === ADD_NAME_ACTIVITY_ID);

  async function addPerson(name: string, note: string, phone: PersonPhone | null, amwayCode: string | null, extras: { readonly owner: OwnerChoice; readonly priority: PriorityLevel | null; readonly birthday: PersonBirthday | null }): Promise<void> {
    setError(null);
    const personId = crypto.randomUUID();
    await eventStore.append({
      type: 'person_added',
      payload: {
        personId,
        name,
        ...(note === '' ? {} : { note }), ...(phone === null ? {} : { phone }),
        ...(amwayCode === null ? {} : { amwayCode }),
        ...(extras.birthday === null ? {} : { birthday: extras.birthday }),
      },
    });
    // Stories 099–100: Phụ trách and my priority level chosen while adding.
    for (const extra of newPersonExtras(personId, extras, owner === undefined ? null : { meId: owner.meId, spouseId: owner.spouseId })) await eventStore.append(extra);
    if (addNameType !== undefined) {
      try {
        await eventStore.append({
          type: 'activity_logged',
          payload: { activityType: addNameType.id, xp: addNameType.xp, personId },
        });
        setAddedXp(addNameType.xp);
      } catch (e) {
        console.error('[people] add_name activity failed', e);
        setError(STRINGS.personSaveError);
      }
    } else {
      setAddedXp(null);
    }
    await reload();
    // The person is saved: collapse "Thêm người" (crm rule 12, 2026-11-22). An empty book never
    // gets here with zero people, so it still opens automatically.
    setShowAdd(false);
  }

  const dupCodes = findDuplicateCodes(people);
  const ownerFilter: OwnerFilter = owner === undefined ? 'all' : readOwnerFilter(events, others);
  const ownerScoped = filterByOwner(allPeople, ownerFilter, ownerOthers);
  const counts = countContacts(ownerScoped, priority);
  const ownerCounts = Object.fromEntries(OWNER_FILTERS.map((f) => [f, filterContacts(filterByOwner(allPeople, f, ownerOthers), filter, priority).length])) as Record<OwnerFilter, number>;
  const listed = filterContacts(ownerScoped, filter, priority);
  // Story 052: my chosen order (synced with my account); an NPP-only order outside NPP falls back.
  const chosenSort = readContactSort(events, others);
  const sortOptions = CONTACT_SORTS.filter((k) => filter === 'npp' || !NPP_ONLY_SORTS.includes(k)).filter((k) => nppProgress !== undefined || (k !== 'xpTotal' && k !== 'xp7d'));
  const activeSort: ContactSort = sortOptions.includes(chosenSort) ? chosenSort : DEFAULT_CONTACT_SORT;
  const inFilter = pinPriority(sortContacts(listed, allPeople, activeSort, nppProgress), priority);
  const now = new Date();
  const chooseSort = async (key: ContactSort) => {
    setSortOpen(false);
    if (key === chosenSort) return;
    try {
      await eventStore.append({ type: 'settings_changed', payload: { contactSort: key } });
      await reload();
    } catch (e) {
      console.error('[people] could not save the sort', e);
      setError(STRINGS.personSaveError);
    }
  };
  const chooseOwner = async (value: OwnerFilter) => {
    if (value === ownerFilter) return;
    try {
      // Rides on the synced contactSort setting, so it follows my account (story 066).
      await eventStore.append({ type: 'settings_changed', payload: { contactSort: chosenSort, contactOwner: value } });
      await reload();
    } catch (e) {
      console.error('[people] could not save the owner filter', e);
      setError(STRINGS.personSaveError);
    }
  };
  const shown = searchPeopleByName(inFilter, query);
  const filterNames: Record<ContactsFilter, string> = {
    all: STRINGS.filterAll,
    prioA: STRINGS.filterPriority('A'),
    prioB: STRINGS.filterPriority('B'),
    prioC: STRINGS.filterPriority('C'),
    kh: STRINGS.filterKh,
    npp: STRINGS.filterNpp,
  };
  const emptyText: Record<ContactsFilter, { title: string; body: string }> = {
    all: { title: STRINGS.emptyAllTitle, body: STRINGS.peopleEmptyBody },
    prioA: { title: STRINGS.filterPriority('A'), body: STRINGS.emptyPriorityBody },
    prioB: { title: STRINGS.filterPriority('B'), body: STRINGS.emptyPriorityBody },
    prioC: { title: STRINGS.filterPriority('C'), body: STRINGS.emptyPriorityBody },
    kh: { title: STRINGS.filterKh, body: STRINGS.emptyKhBody },
    npp: { title: STRINGS.filterNpp, body: STRINGS.emptyNppBody },
  };
  const pendingPairs = pendingDuplicates(allPeople, events, PEOPLE_CONFIG);
  const unassigned = listUnassignedActivities(events, deriveActivityOwners(events));

  return (
    <main className="screen screen--tabbed">
      <header className="screen__header">
        {onBack !== undefined && (
          <button type="button" className="back-button" onClick={onBack}>
            ‹ {STRINGS.boardBackFromContacts}
          </button>
        )}
        <div className="today-header">
          <h1 className="screen__title">{STRINGS.peopleTitle}</h1>
          {/* Filter as a dropdown in the header (2026-11-24): the list starts higher on the phone. */}
          <div className="filter-select">
            <button type="button" className="filter-select__button" onClick={() => setFilterOpen(true)} aria-haspopup="dialog" aria-label={`${STRINGS.filterBarLabel}: ${filterChipLabel(filterNames[filter], counts[filter])}${ownerFilter === 'all' ? '' : `, ${STRINGS.ownerFilterAria[ownerFilter]}`}`}>
              {ownerFilter !== 'all' && <span className={`added-dot added-dot--${ownerFilter === 'mine' ? 'mine' : 'spouse'}`} aria-hidden="true" />}
              <span className="filter-select__text">{filterChipLabel(filter === 'kh' ? STRINGS.filterKhShort : filterNames[filter], counts[filter])}</span>
            </button>
          </div>
        </div>
      </header>

      {pendingPairs > 0 && onOpenDuplicates !== undefined && (
        <button type="button" className="button button--secondary dup-entry" onClick={onOpenDuplicates}>
          {duplicatesEntryLabel(pendingPairs)}
        </button>
      )}

      {/* "Đã thêm người · +XP" is not repeated here: the XP popup already shows it (2026-11-26). */}
      {(addOpen || error !== null) && (
        <section className="card person-section" aria-label={STRINGS.addPersonTitle}>
          {addOpen && (
            <>
              <h2 className="person-section__heading">{STRINGS.addPersonTitle}</h2>
              <AddPersonForm people={people} onSubmit={addPerson} {...(owner === undefined ? {} : { spouseName: owner.spouseName })} />
            </>
          )}
          {error !== null && (
            <p className="message message--error" role="alert">
              {error}
            </p>
          )}
        </section>
      )}

      <div className="search-row">
        {allPeople.length > 0 && (
          <div className="search-field" role="search">
            <input
              className="note__input search-field__input"
              type="search"
              enterKeyHint="search"
              value={query}
              placeholder={STRINGS.searchPlaceholder}
              onChange={(e) => setQuery(e.target.value)}
              autoComplete="off"
              aria-label={STRINGS.searchLabel}
              ref={searchRef}
            />
            {/* 2026-12-02: a small ✕ clears the search at once. */}
            {query !== '' && (
              <button
                type="button"
                className="search-field__clear"
                aria-label={STRINGS.searchClear}
                onClick={() => {
                  setQuery('');
                  searchRef.current?.focus();
                }}
              >
                ✕
              </button>
            )}
          </div>
        )}
        {allPeople.length > 0 && (
          <button
            type="button"
            className="icon-button"
            aria-haspopup="dialog"
            aria-label={contactSortAria(STRINGS.contactSortNames[activeSort])}
            title={contactSortAria(STRINGS.contactSortNames[activeSort])}
            onClick={() => setSortOpen(true)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4" />
            </svg>
          </button>
        )}
        <button
          type="button"
          className={addOpen ? 'icon-button icon-button--open' : 'icon-button'}
          aria-expanded={addOpen}
          aria-label={addOpen ? STRINGS.addPersonToggleClose : STRINGS.addPersonToggleOpen}
          title={addOpen ? STRINGS.addPersonToggleClose : STRINGS.addPersonToggleOpen}
          onClick={() => setShowAdd(!addOpen)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            {addOpen ? <path d="M6 6l12 12M18 6 6 18" /> : <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M19 8v6" /><path d="M22 11h-6" /></>}
          </svg>
        </button>
      </div>

      {filterOpen && (
        <Dialog title={STRINGS.filterSheetTitle} onClose={() => setFilterOpen(false)} variant="sheet">
          {owner !== undefined && <p className="sort-options__group">{STRINGS.filterKindGroup}</p>}
          <ul className="sort-options">
            {CONTACTS_FILTERS.map((f) => (
              <li key={f}>
                <button type="button" className={f === filter ? 'sort-option sort-option--on' : 'sort-option'} aria-pressed={f === filter} onClick={() => { setFilter(f); setFilterOpen(false); }}>
                  <span className="sort-option__text">
                    <span className="sort-option__name">
                      {PRIORITY_LEVELS.map((lv) => PRIORITY_FILTER[lv] === f && <PriorityBadge key={lv} level={lv} decorative />)}
                      {filterNames[f]}
                    </span>
                  </span>
                  <span className="sort-option__end">
                    <span className="sort-option__count">{counts[f]}</span>
                    {f === filter && <span aria-hidden="true">✓</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {owner !== undefined && (
            <>
              <p className="sort-options__group">{STRINGS.filterOwnerGroup}</p>
              <ul className="sort-options">
                {OWNER_FILTERS.map((f) => (
                  <li key={f}>
                    <button type="button" className={f === ownerFilter ? 'sort-option sort-option--on' : 'sort-option'} aria-pressed={f === ownerFilter} onClick={() => { setFilterOpen(false); void chooseOwner(f); }}>
                      <span className="sort-option__text sort-option__text--row">
                        {f !== 'all' && <span className={`added-dot added-dot--${f === 'mine' ? 'mine' : 'spouse'}`} aria-hidden="true" />}
                        <span className="sort-option__name">{f === 'all' ? STRINGS.ownerAll : f === 'mine' ? STRINGS.ownerMine : STRINGS.ownerSpouse(owner.spouseName)}</span>
                      </span>
                      <span className="sort-option__end">
                        <span className="sort-option__count">{ownerCounts[f]}</span>
                        {f === ownerFilter && <span aria-hidden="true">✓</span>}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <p className="message filter-sheet__note">
                <span className="added-dot added-dot--both" aria-hidden="true" />
                {STRINGS.ownerBothNote}
              </p>
            </>
          )}
        </Dialog>
      )}

      {sortOpen && (
        <Dialog title={STRINGS.contactSortTitle} onClose={() => setSortOpen(false)} variant="sheet">
          <ul className="sort-options">
            {sortOptions.map((key, i) => (
              <li key={key}>
                {i > 0 && NPP_ONLY_SORTS.includes(key) && !NPP_ONLY_SORTS.includes(sortOptions[i - 1] as ContactSort) && <p className="sort-options__group">{STRINGS.contactSortNppGroup}</p>}
                <button type="button" className={key === activeSort ? 'sort-option sort-option--on' : 'sort-option'} aria-pressed={key === activeSort} onClick={() => void chooseSort(key)}>
                  <span className="sort-option__text">
                    <span className="sort-option__name">{STRINGS.contactSortNames[key]}</span>
                    {STRINGS.contactSortHints[key] !== '' && <span className="sort-option__hint">{STRINGS.contactSortHints[key]}</span>}
                  </span>
                  {key === activeSort && <span aria-hidden="true">✓</span>}
                </button>
              </li>
            ))}
          </ul>
        </Dialog>
      )}

      {inFilter.length > 0 && shown.length === 0 ? (
        <p className="message" role="status">
          {STRINGS.searchNoMatch}
        </p>
      ) : shown.length === 0 ? (
        <section className="card card--welcome">
          <h2 className="person-section__heading">{emptyText[filter].title}</h2>
          <p className="message">{emptyText[filter].body}</p>
        </section>
      ) : (
        <ul className="people-list">
          {shown.map((person) =>
              <li key={person.personId}>
                <button type="button" className="person-row" onClick={() => setOpenId(person.personId)}>
                  <span className="person-row__main">
                    {(() => {
                      // Story 064: orange dot = my spouse added it, purple = both of us had it before the merge.
                      // Story 100: my level A/B/C and 🎂 on the birthday after the name.
                      const dot = addedByDot(person, ownerOthers);
                      const level = priority.get(person.personId);
                      const cake = person.birthday != null && daysUntilBirthday(person.birthday, today) === 0;
                      return dot === null && level === undefined && !cake ? (
                        <span className="person-row__name">{person.name}</span>
                      ) : (
                        <span className="person-row__name-line">
                          <span className="person-row__name">{person.name}</span>
                          {level !== undefined && <PriorityBadge level={level} />}
                          {cake && (
                            <span className="birthday-cake" role="img" aria-label={STRINGS.birthdayToday}>
                              🎂
                            </span>
                          )}
                          {dot !== null && <span className={`added-dot added-dot--${dot}`} role="img" aria-label={STRINGS.addedByDot[dot]} />}
                        </span>
                      );
                    })()}
                    {dupCodes.has(person.personId) && (
                      <span className="person-row__warn">{duplicateCodeWarning(duplicateCodeNames(dupCodes.get(person.personId) ?? []))}</span>
                    )}
                    {(() => {
                      // Story 060: an F1 NPP shows today's goal and its streak under the name, in every filter.
                      const f1 = person.label === 'NPP' && person.amwayCode != null ? nppProgress?.get(person.amwayCode) : undefined;
                      if (f1 === undefined) return null;
                      return (
                        <span className="person-row__f1" aria-label={f1RowAria(f1.goalToday === true, f1.streak)}>
                          <span className={f1.goalToday === true ? 'goal-dot goal-dot--ok' : 'goal-dot'} aria-hidden="true">
                            {f1.goalToday === true ? '✓' : ''}
                          </span>
                          <span className={f1.streak > 0 ? 'streak-mark' : 'streak-mark streak-mark--zero'} aria-hidden="true">
                            🔥{f1.streak}
                          </span>
                        </span>
                      );
                    })()}
                  </span>
                  {person.label != null && <LabelBadge label={person.label} />}
                  {(() => {
                    const days = calendarDaysSince(person.lastContactAt ?? null, now);
                    const cls = days === null ? 'person-row__days person-row__days--none' : days >= CONTACT_STALE_DAYS ? 'person-row__days person-row__days--stale' : 'person-row__days';
                    return (
                      <span className={cls} aria-label={contactDaysAria(days)} title={contactDaysAria(days)}>
                        {days !== null && (
                          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                            <circle cx="12" cy="12" r="9" />
                            <path d="M12 7v5l3 2" />
                          </svg>
                        )}
                        <span aria-hidden="true">{days === null ? '—' : days}</span>
                      </span>
                    );
                  })()}
                </button>
              </li>
          )}
        </ul>
      )}

      {unassigned.length > 0 && (
        <section className="card person-section" aria-label={STRINGS.legacyTitle}>
          <h2 className="person-section__heading">{STRINGS.legacyTitle}</h2>
          <p className="message">{people.length === 0 ? STRINGS.legacyNoPeople : STRINGS.legacyPrompt}</p>
          <ul className="people-list">
            {unassigned.map(({ event, unknownOwner }) => (
              <LegacyActivityRow
                key={event.id}
                event={event}
                unknownOwner={unknownOwner}
                activityTypes={activityTypes}
                people={people}
                eventStore={eventStore}
                onAssigned={reload}
              />
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}

interface LegacyActivityRowProps {
  readonly event: LogEvent;
  readonly unknownOwner: boolean;
  readonly activityTypes: readonly ActivityType[];
  readonly people: readonly Person[];
  readonly eventStore: EventStore;
  readonly onAssigned: () => Promise<void>;
}

/** One activity without an owner (or with a missing one) plus a person picker; reassigning keeps XP. */
function LegacyActivityRow({ event, unknownOwner, activityTypes, people, eventStore, onAssigned }: LegacyActivityRowProps) {
  const [personId, setPersonId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const typeId = event.payload.activityType;
  const typeName = activityTypes.find((t) => t.id === typeId)?.name ?? STRINGS.legacyUnknownActivity;

  async function assign(): Promise<void> {
    if (personId === '') return;
    setBusy(true);
    setError(false);
    try {
      await eventStore.append({ type: 'activity_reassigned', payload: { activityId: event.id, personId } });
      await onAssigned();
    } catch (e) {
      console.error('[people] reassign failed', e);
      setError(true);
      setBusy(false);
    }
  }

  return (
    <li className="legacy-row">
      <p className="legacy-row__title">
        <strong>{typeName}</strong> · {shortDateLabel(event.timestamp)}
        {unknownOwner && <span className="legacy-row__unknown"> · {STRINGS.legacyUnknownPerson}</span>}
      </p>
      <div className="button-row">
        <select
          className="select"
          value={personId}
          onChange={(e) => setPersonId(e.target.value)}
          disabled={busy || people.length === 0}
          aria-label={STRINGS.legacyPickPerson}
        >
          <option value="">{STRINGS.legacyPickPerson}</option>
          {people.map((p) => (
            <option key={p.personId} value={p.personId}>
              {p.name}
            </option>
          ))}
        </select>
        <button type="button" className="button button--secondary" onClick={() => void assign()} disabled={busy || personId === ''}>
          {STRINGS.legacyAssign}
        </button>
      </div>
      {error && (
        <p className="message message--error" role="alert">
          {STRINGS.personSaveError}
        </p>
      )}
    </li>
  );
}
