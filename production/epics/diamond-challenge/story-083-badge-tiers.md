# Story 083: Mốc huy hiệu bắt đầu 1, 2, 3, 5 và ghi nhận lặng lẽ

> **Epic**: diamond-challenge
> **Status**: Complete
> **Layer**: Feature
> **Type**: Config/Data
> **Estimate**: S
> **Manifest Version**: N/A (minimal — no control manifest)
> **Last Updated**: 2026-11-28

## Context

**GDD**: `design/game-brief.md` (Huy hiệu; stories 046–047, 082)
**Requirement**: Phản hồi 2026-11-28: các huy hiệu có dãy mốc dùng tối đa 1, 2, 3, 5 lúc đầu để khuyến khích người mới, rồi số tròn dày dần; Tích luỹ XP 100, 200, 300…; Ngày bùng nổ 100, 200, 300…; Tuần bứt phá 100…1.000. Huy hiệu được bù do đổi mốc thì ghi nhận lặng lẽ. Bảng đã duyệt.

**ADR Governing Implementation**: N/A (minimal — no ADRs)
**ADR Decision Summary**: N/A (minimal — no ADRs)
**ADR Version**: N/A (minimal — no ADRs)

**Engine**: Web (React 19 / Vite 8 / TypeScript 6) | **Risk**: NOT ASSESSED (no VERSION.md risk rating)
**Engine Notes**: none (no ADR engine-compatibility analysis at minimal)

**Control Manifest Rules (this layer)**: N/A (minimal — no control manifest)

---

## Acceptance Criteria

- [x] Mọi huy hiệu đếm (trừ XP) bắt đầu 1, 2, 3 (hoặc 2, 3, 5 khi đã có huy hiệu "đầu tiên" riêng); mốc theo bảng đã duyệt. Có unit test.
- [x] Tích luỹ XP 100, 200, 300, 500, 1.000 … 50.000; Ngày bùng nổ 100, 200, 300, 500, 1.000; Tuần bứt phá 100, 200, 300, 500, 750, 1.000.
- [x] Huy hiệu đạt được chỉ vì đổi mốc được ghi nhận lặng lẽ một lần theo `badgeTiersVersion` (2), không bật popup; huy hiệu mới sau đó vẫn chúc mừng như thường. Có unit test cho phiên bản đã ghi nhận.
- [x] Thẻ và bảng mốc vừa màn 320px.

## Files

- `src/content/badges.json` (thresholds), `src/config/game-config.json` (`badgeTiersVersion`), `src/domain/achievements.ts` (`badgeTiersVersion` in `readAcknowledged`), `src/ui/achievements-overlay.tsx` (silent reseed)
- `tests/unit/badges/badges.test.ts`, `tests/unit/achievements/achievements.test.ts` (seen failing first)
- `production/qa/evidence/story-083-badge-tiers/`

## Completion Notes
**Completed**: 2026-11-28
**Criteria**: 4/4 passing (none deferred)
**Deviations**: Advisory: 285 badges in all (267 tiered + 18 stage); a badge reached for real in the same moment as the update is also acknowledged silently
**Test Evidence**: unit tests above; capture with an account seeded at version 1: no popup for the new tiers, `badgeTiersSeeded: 2` recorded, Huy hiệu tab and tier lists at 390 and 320px; full suite 875 passing
**Reviewed by**: self, no independent review
