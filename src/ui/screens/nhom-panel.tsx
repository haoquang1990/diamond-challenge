import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import gameConfig from '../../config/game-config.json';
import type { EventStore } from '../../data/event-store';
import { CHEER_MAX_LENGTH, cheerBatch, cleanCheerMessage, notifyCheer, parseGroupConfig, sendCheer } from '../../data/group-service';
import { loadNhomPeople, metToday, nhomSummary, streakAtRisk, weeklyRanking, xpOfToday } from '../../data/nhom-service';
import type { NhomPerson, NhomRelation } from '../../data/nhom-service';
import { CHEER_XP, buildCheerXpEvent } from '../../domain/cheer-xp';
import { derivePeople } from '../../domain/people';
import { computeShareProgress, otherMemberIds, weekStartKey } from '../../domain/progress';
import { linkedContactNames, localDayKey } from '../group-helpers';
import { PEOPLE_CONFIG } from '../people-config';
import { STRINGS, cheerCounterVisible, cheerSendLabel, noteCounterLabel } from '../strings';
import { Dialog } from './person-form';

const GROUP_CONFIG = parseGroupConfig(gameConfig);
const CARD = gameConfig.nhomCard;

/** Inputs shared by the Hôm nay card and the Nhóm page. */
export interface NhomProps {
  readonly clientPromise: Promise<SupabaseClient>;
  /** Signed-in account: its household sends the cheers. */
  readonly accountId: string;
  readonly eventStore: EventStore;
  /** My household members' ids, so my spouse's cheers do not count against my XP cheers. */
  readonly memberIds: ReadonlySet<string>;
  readonly dataVersion?: number;
  readonly now?: () => Date;
  readonly timeZone?: string;
  /** A cheer earned XP (Hôm nay reads its goal again). */
  readonly onXp?: () => void;
}

/** Loads my Nhóm and handles a cheer: picker, send, push, +XP. */
export function useNhom({ clientPromise, accountId, eventStore, memberIds, onXp, dataVersion = 0, now = () => new Date(), timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone }: NhomProps) {
  const [people, setPeople] = useState<NhomPerson[] | null>(null);
  const [names, setNames] = useState<ReadonlyMap<string, string>>(() => new Map());
  const [myXpWeek, setMyXpWeek] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);
  const [picking, setPicking] = useState<NhomPerson | null>(null);
  /** Story 098: the XP this cheer would still earn today (shown on the send button), or null. */
  const [pickXp, setPickXp] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ readonly text: string; readonly error: boolean } | null>(null);

  useEffect(() => {
    if (!navigator.onLine) return undefined;
    let cancelled = false;
    void clientPromise.then(loadNhomPeople).then((list) => {
      if (!cancelled && list !== null) setPeople(list);
    });
    return () => {
      cancelled = true;
    };
  }, [clientPromise, dataVersion, reloadKey]);
  useEffect(() => {
    let cancelled = false;
    eventStore
      .list()
      .then((events) => {
        if (cancelled) return;
        setNames(linkedContactNames(derivePeople(events, PEOPLE_CONFIG)));
        setMyXpWeek(computeShareProgress(events, now(), { dailyXpGoal: gameConfig.dailyXpGoal }, timeZone, otherMemberIds(events, memberIds)).xpWeek);
      })
      .catch((error: unknown) => console.error('[nhom] could not read contact names', error));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventStore, dataVersion, reloadKey]);

  const nameOf = (p: NhomPerson) => names.get(p.userId) ?? p.name ?? STRINGS.groupMemberUnnamed;

  const send = async (person: NhomPerson, message: string) => {
    setBusy(true);
    setNotice(null);
    const target = { toHouseholdId: person.householdId, ...(person.relation === 'spouse' || person.relation === 'friend' ? { toUserId: person.userId } : {}) };
    try {
      const client = await clientPromise;
      const own = await client.from('household_members').select('household_id').eq('user_id', accountId).is('left_at', null).maybeSingle();
      const fromHouseholdId = (own.data as { household_id?: string } | null)?.household_id;
      if (own.error || fromHouseholdId === undefined) throw new Error('no household');
      const result = await sendCheer(client, { fromHouseholdId, ...target, message, messages: GROUP_CONFIG.cheerMessages });
      if (result.ok) {
        void notifyCheer(client, target);
        const events = await eventStore.list();
        const xpEvent = buildCheerXpEvent(events, now(), timeZone, otherMemberIds(events, memberIds), target);
        if (xpEvent !== null) {
          await eventStore.append(xpEvent);
          onXp?.();
        }
        setNotice({ text: xpEvent === null ? STRINGS.groupCheerSent : STRINGS.nhomCheerSentXp(CHEER_XP.xp), error: false });
        setPicking(null);
        setReloadKey((k) => k + 1);
      } else {
        setNotice({ text: STRINGS.groupCheerErrors[result.error], error: true });
        if (result.error === 'already') {
          setPicking(null);
          setReloadKey((k) => k + 1);
        }
      }
    } catch (error) {
      console.error('[nhom] cheer failed', error);
      setNotice({ text: STRINGS.groupCheerErrors.network, error: true });
    }
    setBusy(false);
  };

  const picker =
    picking === null ? null : (
      <CheerPicker name={nameOf(picking)} xp={pickXp} busy={busy} error={notice?.error === true ? notice.text : null} onCancel={() => setPicking(null)} onSend={(m) => void send(picking, m)} />
    );
  return { people, nameOf, picker, notice, busy, open: (p: NhomPerson) => {
    setNotice(null);
    setPicking(p);
    setPickXp(null);
    const target = { toHouseholdId: p.householdId, ...(p.relation === 'spouse' || p.relation === 'friend' ? { toUserId: p.userId } : {}) };
    void eventStore
      .list()
      .then((events) => {
        const xp = buildCheerXpEvent(events, now(), timeZone, otherMemberIds(events, memberIds), target)?.payload.xp;
        setPickXp(typeof xp === 'number' && xp > 0 ? xp : null);
      })
      .catch(() => setPickXp(null));
  }, refresh: () => setReloadKey((k) => k + 1), today: localDayKey(now()), now,
  /** ⏳ for this person now (from `nhomCard.streakRiskFromHour`, local time). */
  atRisk: (p: NhomPerson) => streakAtRisk(p, localDayKey(now()), localHour(now(), timeZone), CARD.streakRiskFromHour), ranking: people === null ? null : weeklyRanking(people, myXpWeek, weekStartKey(now(), timeZone)), weekStart: weekStartKey(now(), timeZone) };
}

/**
 * "Cổ vũ [tên]": a standard line or my own words. Story 098: compact so it fits one screen — the
 * name in the title, ↻ beside "Chọn một lời", 4 lines, a one-line field, the XP on the send button.
 */
function CheerPicker({ name, xp, busy, error, onSend, onCancel }: { readonly name: string; readonly xp: number | null; readonly busy: boolean; readonly error: string | null; readonly onSend: (message: string) => void; readonly onCancel: () => void }) {
  const [choice, setChoice] = useState(0);
  const [custom, setCustom] = useState('');
  // 2026-11-28: a few random lines of ~100; "Câu khác" shows others, never the batch just shown.
  const [options, setOptions] = useState<readonly string[]>(() => cheerBatch(GROUP_CONFIG.cheerMessages, [], gameConfig.cheerPicker.batchSize));
  const more = () => {
    setOptions(cheerBatch(GROUP_CONFIG.cheerMessages, options, gameConfig.cheerPicker.batchSize));
    setChoice(0);
  };
  const chosen = custom.trim() !== '' ? cleanCheerMessage(custom) : (options[choice] ?? null);
  return (
    <Dialog title={STRINGS.cheerPickTitleFor(name)} onClose={onCancel}>
      <fieldset className="cheer-pick" disabled={custom.trim() !== '' || busy}>
        <div className="cheer-pick__head">
          <legend className="note__label">{STRINGS.cheerPickLabel}</legend>
          {GROUP_CONFIG.cheerMessages.length > options.length && (
            <button type="button" className="icon-button cheer-pick__more" onClick={more} aria-label={STRINGS.cheerMore} title={STRINGS.cheerMore}>
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
                <path d="M21 3v5h-5" />
                <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
                <path d="M8 16H3v5" />
              </svg>
            </button>
          )}
        </div>
        {options.map((text, i) => (
          <label key={text} className={i === choice && custom.trim() === '' ? 'cheer-pick__option cheer-pick__option--on' : 'cheer-pick__option'}>
            <input type="radio" name="cheer-pick" checked={i === choice} onChange={() => setChoice(i)} />
            <span>{text}</span>
          </label>
        ))}
      </fieldset>
      <label className="note popup__field">
        <input
          className="note__input"
          type="text"
          maxLength={CHEER_MAX_LENGTH}
          value={custom}
          placeholder={STRINGS.cheerCustomPlaceholder}
          aria-label={STRINGS.cheerCustomLabel}
          onChange={(e) => setCustom(e.target.value)}
          disabled={busy}
        />
        {cheerCounterVisible(custom.length, CHEER_MAX_LENGTH) && <span className="popup__counter">{noteCounterLabel(custom.length, CHEER_MAX_LENGTH)}</span>}
      </label>
      {error !== null && (
        <p className="message message--error" role="alert">
          {error}
        </p>
      )}
      <div className="button-row popup__actions">
        <button type="button" className="button button--secondary" onClick={onCancel} disabled={busy}>
          {STRINGS.cheerCancel}
        </button>
        <button type="button" className="button button--primary cheer-pick__send" onClick={() => chosen !== null && onSend(chosen)} disabled={chosen === null || busy || !navigator.onLine}>
          {cheerSendLabel(xp)}
        </button>
      </div>
    </Dialog>
  );
}

/** The hour (0–23) of `now` in `timeZone`. */
function localHour(now: Date, timeZone: string): number {
  return Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone }).format(now)) % 24;
}

const TAGS: Record<NhomRelation, string> = { spouse: STRINGS.nhomTagSpouse, upline: STRINGS.nhomTagUpline, downline: STRINGS.nhomTagDownline, friend: STRINGS.nhomTagFriend };

/**
 * One person: name with ♥ (vợ/chồng), ✨ (tuyến trên) or ① (F1) after it (bạn bè: none), the goal
 * ring, 🔥 streak with ⏳ when about to lose it, why, and 👏 (✓ once cheered).
 */
export function PersonRow({ person, name, reason, onCheer, disabled, extra, met, risk = false }: {
  readonly person: NhomPerson;
  readonly name: string;
  readonly reason: string | null;
  readonly onCheer: () => void;
  readonly disabled: boolean;
  readonly extra?: string | null;
  /** Page rows: a green ✓ when today's goal is met (an empty ring when not). */
  readonly met?: boolean;
  /** ⏳ after 🔥: the streak is about to be lost tonight. */
  readonly risk?: boolean;
}) {
  return (
    <div className="nhom-row">
      <span className="nhom-row__who">
        <b className="nhom-row__name">
          <span className="nhom-row__name-text">{name}</span>
          {/* 2026-11-28: my spouse gets a heart after the name instead of a "Vợ/chồng" tag. */}
          {person.relation === 'spouse' && (
            <span className="nhom-heart" role="img" aria-label={TAGS.spouse}>
              ♥
            </span>
          )}
          {person.relation === 'upline' && (
            <span className="nhom-upline" role="img" aria-label={TAGS.upline}>
              ✨
            </span>
          )}
          {person.relation === 'downline' && (
            <span className="nhom-f1" role="img" aria-label={TAGS.downline}>
              1
            </span>
          )}
        </b>
        <small>
          {/* Story 087: an F1 account not activated yet says so instead of an empty line. */}
          {person.activated === false && <span className="nhom-inactive">{STRINGS.f1NotActivated}</span>}
          {met !== undefined && (
            <span className={met ? 'goal-dot goal-dot--ok' : 'goal-dot'} role="img" aria-label={met ? STRINGS.nhomMetToday : STRINGS.nhomNotMetShort}>
              {met ? '✓' : ''}
            </span>
          )}
          {person.streak !== null && <span className={person.streak > 0 ? 'streak-mark' : 'streak-mark streak-mark--zero'}>🔥{person.streak}</span>}
          {risk && (
            <span className="nhom-risk" role="img" aria-label={STRINGS.nhomStreakAtRisk}>
              ⏳
            </span>
          )}
          {reason !== null && <span>· {reason}</span>}
          {extra != null && <span>{person.streak === null ? extra : `· ${extra}`}</span>}
        </small>
      </span>
      {/* Story 080: ✓ once cheered today, still tappable to cheer again (the server allows 3 a day). */}
      {person.cheeredToday ? (
        <button type="button" className="nhom-cheer nhom-cheer--done" aria-label={STRINGS.nhomCheerAgainAria(name)} onClick={onCheer} disabled={disabled}>
          ✓
        </button>
      ) : (
        <button type="button" className="nhom-cheer" aria-label={STRINGS.nhomCheerAria(name)} onClick={onCheer} disabled={disabled}>
          👏
        </button>
      )}
    </div>
  );
}

/**
 * Body of the Hôm nay "Nhóm" card (story 070): "x/y đã đạt mục tiêu hôm nay" with a bar, up to
 * three people to cheer (about to lose a streak first) with 👏 +XP, or "cả nhóm đều đạt", or a
 * "+ Kết bạn" button when the Nhóm is empty.
 */
export function NhomCardBody(props: NhomProps & { readonly onAddFriend: () => void }) {
  const n = useNhom(props);
  if (n.people === null) return null;
  if (n.people.length === 0)
    return (
      <>
        <p className="card__body">{STRINGS.nhomEmpty}</p>
        <button type="button" className="button button--secondary" onClick={props.onAddFriend}>
          {STRINGS.friendAdd}
        </button>
      </>
    );
  const s = nhomSummary(n.people, n.today, n.now(), CARD.needsShown);
  // 2026-11-28: "sắp mất chuỗi" is now ⏳ after 🔥 (from the configured hour).
  const reason = (p: (typeof s.needs)[number]) => (p.daysAway !== null ? STRINGS.nhomDaysAway(p.daysAway) : null);
  return (
    <>
      <div className="nhom-stack">
        <span className="nhom-sum">{STRINGS.nhomMetLine(s.met, s.total)}</span>
        <span className="nhom-bar" aria-hidden="true">
          <i style={{ width: `${s.total === 0 ? 0 : (100 * s.met) / s.total}%` }} />
        </span>
      </div>
      {s.needs.length === 0 ? (
        <p className="nhom-allgood">{STRINGS.nhomAllMet}</p>
      ) : (
        <>
          <p className="nhom-label">
            <span>{STRINGS.nhomNotMet}</span>
            <span className="nhom-label__xp">{STRINGS.nhomXpEach(CHEER_XP.xp)}</span>
          </p>
          {s.needs.map((p) => (
            <PersonRow
              key={p.userId}
              person={p}
              name={n.nameOf(p)}
              reason={reason(p)}
              // 2026-11-28: the goal ring shows here too (empty: not met yet today).
              met={p.streak === null ? undefined : metToday(p, n.today)}
              risk={n.atRisk(p)}
              onCheer={() => n.open(p)}
              disabled={n.busy || !navigator.onLine}
            />
          ))}
          <p className="nhom-note">{STRINGS.nhomXpLimit(CHEER_XP.maxPerDay)}</p>
        </>
      )}
      {n.notice !== null && !n.notice.error && (
        <p className="message" role="status">
          {n.notice.text}
        </p>
      )}
      <RankStrip n={n} />
      {n.picker}
    </>
  );
}

/** "#3 tuần này · còn 31 XP để vượt …" (story 071); hidden when nobody else is ranked. */
function RankStrip({ n }: { readonly n: NhomState }) {
  const r = n.ranking;
  if (r === null || r.rows.length < 2) return null;
  const ahead = r.ahead === null ? null : r.rows.find((x) => x.userId === r.ahead!.userId)?.person ?? null;
  return (
    <p className="nhom-rank">
      <b>#{r.myRank}</b>
      <span>{r.ahead !== null && ahead !== null ? STRINGS.nhomRankBehind(r.ahead.gap, n.nameOf(ahead)) : STRINGS.nhomRankLead(r.lead)}</span>
    </p>
  );
}

/** "Xếp hạng tuần này" of the Nhóm page (story 071). */
export function RankingSection({ n }: { readonly n: NhomState }) {
  const r = n.ranking;
  if (r === null || r.rows.length < 2) return null;
  const monday = new Date(`${n.weekStart}T00:00:00`);
  const sunday = new Date(monday.getTime() + 6 * 86_400_000);
  const dm = (d: Date) => `${d.getDate()}/${d.getMonth() + 1}`;
  return (
    <section className="group-section" aria-label={STRINGS.nhomRankTitle}>
      <h2 className="settings-group nhom-rank__head">
        <span>{STRINGS.nhomRankTitle}</span>
        <span className="nhom-rank__week">{STRINGS.nhomRankWeek(dm(monday), dm(sunday))}</span>
      </h2>
      <ol className="card nhom-rank__list">
        {r.rows.map((row, i) => (
          <li key={row.userId} className={row.userId === 'me' ? 'nhom-rank__row nhom-rank__row--me' : 'nhom-rank__row'}>
            <span className="nhom-rank__pos">{i + 1}</span>
            <span className="nhom-rank__name">
              <span className="nhom-row__name-text">{row.person === null ? STRINGS.nhomRankMe : n.nameOf(row.person)}</span>
              {row.person?.relation === 'spouse' && (
                <span className="nhom-heart" role="img" aria-label={TAGS.spouse}>
                  ♥
                </span>
              )}
            </span>
            <b>{STRINGS.nhomRankXp(row.xp)}</b>
          </li>
        ))}
        <li className="message nhom-rank__note">{STRINGS.nhomRankNote}</li>
      </ol>
    </section>
  );
}

/** What a friend chose to share (story 071): "12 việc 7 ngày · KH 3 · NPP 1", or null. */
export function sharedLine(p: NhomPerson): string | null {
  const parts: string[] = [];
  if (p.tasks7d !== null) parts.push(STRINGS.nhomTasks7d(Object.values(p.tasks7d).reduce((a, b) => a + (typeof b === 'number' ? b : 0), 0)));
  if (p.customers !== null) parts.push(STRINGS.nhomKh(p.customers));
  if (p.f1 !== null) parts.push(STRINGS.nhomNpp(p.f1));
  return parts.length === 0 ? null : parts.join(' · ');
}

/** Result of {@link useNhom}. */
export type NhomState = ReturnType<typeof useNhom>;

/** A Nhóm page row: no tag (the section says it), "đạt hôm nay" and XP of 7 days. */
export function pageRow(n: NhomState, p: NhomPerson): ReactNode {
  return (
    <PersonRow
      key={p.userId}
      person={p}
      name={n.nameOf(p)}
      reason={null}
      met={p.streak === null ? undefined : metToday(p, n.today)}
      // Story 087: "Chưa kích hoạt" alone says there are no numbers yet.
      // Story 094: today's XP under the name (it was 7 days).
      extra={p.activated === false ? null : p.xp7d === null ? STRINGS.spouseNoNumbers : STRINGS.nhomXpToday(xpOfToday(p, n.today))}
      risk={n.atRisk(p)}
      onCheer={() => n.open(p)}
      disabled={n.busy || !navigator.onLine}
    />
  );
}

/** Nhóm page sections (story 070): Vợ/chồng, Tuyến trên, Tuyến dưới, each person with 👏. */
export function NhomFamilySections({ n }: { readonly n: NhomState }) {
  if (n.people === null) return null;
  const section = (relation: NhomRelation, title: string) => {
    const list = n.people!.filter((p) => p.relation === relation);
    if (list.length === 0) return null;
    return (
      <section key={relation} className="group-section" aria-label={title}>
        <h2 className="settings-group">{list.length > 1 ? `${title} (${list.length})` : title}</h2>
        <div className="card nhom-list">{list.map((p) => pageRow(n, p))}</div>
      </section>
    );
  };
  return (
    <>
      {n.notice !== null && (
        <p className={n.notice.error ? 'message message--error' : 'message group-notice'} role={n.notice.error ? 'alert' : 'status'}>
          {n.notice.text}
        </p>
      )}
      {section('spouse', STRINGS.nhomSectionSpouse)}
      {section('upline', STRINGS.nhomSectionUpline)}
      {section('downline', STRINGS.nhomSectionDownline)}
    </>
  );
}
