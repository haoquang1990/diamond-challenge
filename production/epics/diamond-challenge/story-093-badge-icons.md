# Story 093: Mỗi huy hiệu một icon riêng

> **Epic**: diamond-challenge
> **Status**: Complete
> **Layer**: Feature
> **Type**: UI
> **Estimate**: S
> **Manifest Version**: N/A (minimal — no control manifest)
> **Last Updated**: 2026-12-02

## Context

**GDD**: `design/game-brief.md` (Huy hiệu; stories 046, 091)
**Requirement**: Phản hồi 2026-12-02: mỗi huy hiệu là một icon; vẽ thêm khoảng 20 icon mới cùng style đã có.

**ADR Governing Implementation**: N/A (minimal — no ADRs)
**ADR Decision Summary**: N/A (minimal — no ADRs)
**ADR Version**: N/A (minimal — no ADRs)

**Engine**: Web (React 19 / Vite 8 / TypeScript 6) | **Risk**: NOT ASSESSED (no VERSION.md risk rating)
**Engine Notes**: none (no ADR engine-compatibility analysis at minimal)

**Control Manifest Rules (this layer)**: N/A (minimal — no control manifest)

---

## Acceptance Criteria

- [x] 25 icon mới cùng kiểu nét (Lucide, như bộ có sẵn): zap, calendarcheck, sunrise, party, medal, chart, footprints, bookopen, history, bookcheck, idcard, phonecall, coffee, couple, flask, megaphone, ticket, network, cart, usercheck, hearthand, blocks, notebook, infinity, badgecheck.
- [x] Mọi thẻ huy hiệu (kể cả 19 "Xong chặng") có icon khác nhau; huy hiệu chặng giữ icon của chặng nên trang Học không đổi. Có unit test.
- [x] Tab Huy hiệu hiển thị đúng ở 390 và 320px.

## Files

- `src/ui/lesson-icons.ts`, `src/content/badges.json`
- `tests/unit/badges/badges.test.ts` (1 test, seen failing first)
- `production/qa/evidence/story-093-badge-icons/`

## Completion Notes
**Completed**: 2026-12-02
**Criteria**: 3/3 passing (none deferred)
**Deviations**: None
**Test Evidence**: unit test above; whole Huy hiệu tab at 390 and 320px; full suite 905 passing
**Reviewed by**: self, no independent review
