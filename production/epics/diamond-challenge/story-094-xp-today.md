# Story 094: Nhóm hiện XP hôm nay dưới tên

> **Epic**: diamond-challenge
> **Status**: Complete
> **Layer**: Feature
> **Type**: Integration
> **Estimate**: S
> **Manifest Version**: N/A (minimal — no control manifest)
> **Last Updated**: 2026-12-03

## Context

**GDD**: `design/game-brief.md` (Nhóm; stories 050, 070, 071)
**Requirement**: Phản hồi 2026-12-03: dưới tên mỗi người trong Nhóm hiện XP theo ngày, không phải 7 ngày.

**ADR Governing Implementation**: N/A (minimal — no ADRs)
**ADR Decision Summary**: N/A (minimal — no ADRs)
**ADR Version**: N/A (minimal — no ADRs)

**Engine**: Web (React 19 / Vite 8 / TypeScript 6) | **Risk**: NOT ASSESSED (no VERSION.md risk rating)
**Engine Notes**: none (no ADR engine-compatibility analysis at minimal)

**Control Manifest Rules (this layer)**: N/A (minimal — no control manifest)

---

## Acceptance Criteria

- [x] App gửi XP của ngày hôm nay (`xp_today`, theo ngày `stats_day`) cùng các số khác; máy chủ lưu và `nhom_people()` trả về (migration `20261203010000`). Có integration test.
- [x] Trang Nhóm: dưới tên mỗi người "🔥n · x XP hôm nay"; số của ngày khác tính 0; chưa có số liệu / chưa kích hoạt như trước.
- [x] App mới gặp máy chủ chưa cập nhật vẫn gửi được các số khác (bỏ `xp_today`). Có unit test.

## Files

- `src/domain/progress.ts` (`xpToday`), `src/data/member-progress-sync.ts`, `src/data/nhom-service.ts` (`xpToday`, `xpOfToday`), `src/ui/screens/nhom-panel.tsx`, `src/ui/strings.ts`, `supabase/migrations/20261203010000_member_progress_xp_today.sql`
- `tests/unit/nhom/ranking.test.ts`, `tests/unit/sync/member-progress-sync.test.ts`, `tests/integration/supabase/friend-share.test.ts` (seen failing first)
- `production/qa/evidence/story-094-xp-today/`

## Completion Notes
**Completed**: 2026-12-03
**Criteria**: 3/3 passing (none deferred)
**Deviations**: Advisory: someone on an older app version shows 0 XP hôm nay until they update
**Test Evidence**: tests above; Nhóm page at 390 and 320px; full suite 907 passing
**Reviewed by**: self, no independent review
