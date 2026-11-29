/** Story 087: an F1 nobody in has activated their account shows one "Chưa kích hoạt" line. Fixed data only. */
import { describe, expect, it } from 'vitest';
import type { GroupHousehold } from '../../../src/data/group-service';
import { applyActivation, nhomSummary, parseNhomRows } from '../../../src/data/nhom-service';
import { householdNeverActivated } from '../../../src/ui/group-helpers';

const house = (activated: (boolean | undefined)[]): GroupHousehold =>
  ({ householdId: 'h', code: null, members: activated.map((a, i) => ({ userId: `u${i}`, displayName: null, phone: '+849', ...(a === undefined ? {} : { activated: a }) })), memberCount: activated.length, lastActivityAt: null, numbers: null, cheeredToday: false }) as unknown as GroupHousehold;

describe('householdNeverActivated', () => {
  it('is true only when every known member is not activated', () => {
    expect(householdNeverActivated(house([false]))).toBe(true);
    expect(householdNeverActivated(house([false, false]))).toBe(true);
    expect(householdNeverActivated(house([false, true]))).toBe(false);
    expect(householdNeverActivated(house([undefined]))).toBe(false);
    expect(householdNeverActivated(house([]))).toBe(false);
  });
});

describe('Nhóm and activation', () => {
  const today = '2026-11-29';
  const rows = parseNhomRows([
    { user_id: 'a', relation: 'downline', household_id: 'ha', display_name: 'Anh A', streak: null, goal_today: false, stats_day: null, cheered_today: false },
    { user_id: 'b', relation: 'downline', household_id: 'hb', display_name: 'Anh B', streak: 2, goal_today: false, stats_day: today, cheered_today: false },
    { user_id: 'c', relation: 'downline', household_id: 'hc', display_name: 'Anh C', streak: 0, goal_today: false, stats_day: today, cheered_today: false },
    { user_id: 's', relation: 'spouse', household_id: 'hm', display_name: 'Minh', streak: null, goal_today: false, stats_day: null, cheered_today: false },
  ]);

  it('marks the F1 accounts not activated yet; others stay unknown', () => {
    const marked = applyActivation(rows, [{ user_id: 'a', activated: false }, { user_id: 'b', activated: true }]);
    expect(marked.map((p) => p.activated)).toEqual([false, true, undefined, undefined]);
  });

  it('lists not-activated people last among those to cheer', () => {
    const marked = applyActivation(rows, [{ user_id: 'a', activated: false }]);
    expect(nhomSummary(marked, today, new Date('2026-11-29T05:00:00Z'), 3).needs.map((p) => p.userId)).toEqual(['b', 's', 'c']);
  });
});
