# Story 095: Huy hiệu ghi nhận ngay cả khi số liệu đến từ máy khác

> **Epic**: diamond-challenge
> **Status**: Complete
> **Layer**: Feature
> **Type**: Integration
> **Estimate**: S
> **Manifest Version**: N/A (minimal — no control manifest)
> **Last Updated**: 2026-12-05

## Context

**GDD**: `design/game-brief.md` (Huy hiệu; stories 016, 046)
**Requirement**: Phản hồi 2026-12-05: huy hiệu "10 khách hàng" hiện vào hôm sau; muốn ghi nhận ngay lúc đạt.

**Cause**: milestones were checked only after my own new events and on a tab change. Danh bạ events of my spouse (or my other device) arrive by sync, which ran only when the app opened or after my own write; the pull did not trigger a check, so the popup waited for a later tab change or the next opening.

**ADR Governing Implementation**: N/A (minimal — no ADRs)
**ADR Decision Summary**: N/A (minimal — no ADRs)
**ADR Version**: N/A (minimal — no ADRs)

**Engine**: Web (React 19 / Vite 8 / TypeScript 6) | **Risk**: NOT ASSESSED (no VERSION.md risk rating)
**Engine Notes**: none (no ADR engine-compatibility analysis at minimal)

**Control Manifest Rules (this layer)**: N/A (minimal — no control manifest)

---

## Acceptance Criteria

- [x] Sau mỗi lần đồng bộ Danh bạ có dữ liệu mới, app kiểm tra huy hiệu ngay (popup hiện mà không cần đổi tab).
- [x] Mở lại app từ nền thì tải thay đổi Danh bạ (của vợ/chồng, máy khác).
- [x] Hai huy hiệu khách hàng có chữ khác nhau: "{n} khách hàng đã chốt" (Bán hàng) và "{n} khách hàng hiện có". Có unit test.

## Files

- `src/app.tsx` (pull counter, pull on return), `src/ui/achievements-overlay.tsx` (`pulledVersion`), `src/content/badges.json`
- `tests/unit/badges/badges.test.ts` (1 test, seen failing first)
- `production/qa/evidence/story-095-badge-on-pull/`

## Completion Notes
**Completed**: 2026-12-05
**Criteria**: 3/3 passing (none deferred)
**Deviations**: Advisory: the same scenario was not re-run on the old build (the comparison command was refused); the cause is read from the code
**Test Evidence**: capture: spouse's sale added on the server while the app is open on Hôm nay; returning to the app shows "2 khách hàng hiện có" without a tab change; full suite 908 passing
**Reviewed by**: self, no independent review
