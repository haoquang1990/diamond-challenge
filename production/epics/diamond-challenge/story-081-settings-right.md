# Story 081: Nút Cài đặt ở ngoài cùng bên phải

> **Epic**: diamond-challenge
> **Status**: Complete
> **Layer**: Feature
> **Type**: UI
> **Estimate**: XS
> **Manifest Version**: N/A (minimal — no control manifest)
> **Last Updated**: 2026-11-28

## Context

**GDD**: `design/game-brief.md` (Hôm nay)
**Requirement**: Phản hồi 2026-11-28: góc trên bên phải màn Hôm nay, đổi chỗ để nút Cài đặt nằm ngoài cùng bên phải, chuỗi 🔥 ở trước.

**ADR Governing Implementation**: N/A (minimal — no ADRs)
**ADR Decision Summary**: N/A (minimal — no ADRs)
**ADR Version**: N/A (minimal — no ADRs)

**Engine**: Web (React 19 / Vite 8 / TypeScript 6) | **Risk**: NOT ASSESSED (no VERSION.md risk rating)
**Engine Notes**: none (no ADR engine-compatibility analysis at minimal)

**Control Manifest Rules (this layer)**: N/A (minimal — no control manifest)

---

## Acceptance Criteria

- [x] Thứ tự góc phải: 🔥 chuỗi ngày, rồi nút Cài đặt ở ngoài cùng bên phải.
- [x] 390 và 320px không tràn ngang.

## Files

- `src/ui/screens/today-screen.tsx` (header order)
- `production/qa/evidence/story-081-settings-right/`

## Completion Notes
**Completed**: 2026-11-28
**Criteria**: 2/2 passing (none deferred)
**Deviations**: None
**Test Evidence**: header at 390 and 320px; full suite passing
**Reviewed by**: self, no independent review
