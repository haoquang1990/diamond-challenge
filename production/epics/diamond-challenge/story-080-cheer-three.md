# Story 080: Cổ vũ lại tối đa 3 lần mỗi người mỗi ngày

> **Epic**: diamond-challenge
> **Status**: Complete
> **Layer**: Feature
> **Type**: Integration
> **Estimate**: XS
> **Manifest Version**: N/A (minimal — no control manifest)
> **Last Updated**: 2026-11-28

## Context

**GDD**: `design/game-brief.md` (Nhóm; stories 049, 070)
**Requirement**: Phản hồi 2026-11-28: nút ✓ xám vẫn bấm được để cổ vũ thêm; tối đa 3 lần/người/ngày.

**ADR Governing Implementation**: N/A (minimal — no ADRs)
**ADR Decision Summary**: N/A (minimal — no ADRs)
**ADR Version**: N/A (minimal — no ADRs)

**Engine**: Web (React 19 / Vite 8 / TypeScript 6) | **Risk**: NOT ASSESSED (no VERSION.md risk rating)
**Engine Notes**: none (no ADR engine-compatibility analysis at minimal)

**Control Manifest Rules (this layer)**: N/A (minimal — no control manifest)

---

## Acceptance Criteria

- [x] Máy chủ cho cùng một người gửi cổ vũ tới cùng một người (vợ/chồng, bạn bè) hoặc một hộ (F1, tuyến trên) tối đa 3 lần mỗi ngày UTC; lần thứ 4 bị từ chối. Có integration test.
- [x] Nút ✓ xám (đã cổ vũ hôm nay) bấm được, mở bảng chọn lời cổ vũ; lần bị từ chối báo "Hôm nay bạn đã cổ vũ người này đủ số lần rồi. Mai cổ vũ tiếp nhé!".
- [x] XP cổ vũ không đổi: +5, tối đa 3 lần mỗi ngày.

## Files

- `supabase/migrations/20261129060000_cheers_three_a_day.sql`, `src/config/game-config.json` (`cheersPerDay` 3), `src/ui/screens/nhom-panel.tsx` (✓ is a button), `src/ui/strings.ts`
- `tests/integration/supabase/cheers-limit.test.ts` (4 tests, seen failing first); `cheers-spouse.test.ts`, `nhom-people.test.ts` pin the limit to 1 for their once-a-day checks
- `production/qa/evidence/story-079-080/` (`*-2-cheer-again-picker.png`)

## Completion Notes
**Completed**: 2026-11-28
**Criteria**: 3/3 passing (none deferred)
**Deviations**: Advisory: the day is the UTC day (07:00 in Vietnam), as before
**Test Evidence**: integration tests above; picker opened from the grey ✓ at 390 and 320px; full suite 872 passing
**Reviewed by**: self, no independent review
