# Story 082: Mốc "Mở rộng danh sách" tăng kiểu Fibonacci

> **Epic**: diamond-challenge
> **Status**: Complete
> **Layer**: Feature
> **Type**: Config/Data
> **Estimate**: XS
> **Manifest Version**: N/A (minimal — no control manifest)
> **Last Updated**: 2026-11-28

## Context

**GDD**: `design/game-brief.md` (Huy hiệu; story 046)
**Requirement**: Phản hồi 2026-11-28: các mốc của huy hiệu "Mở rộng danh sách" tăng theo kiểu Fibonacci, ví dụ 10 20 30 50 80…

**ADR Governing Implementation**: N/A (minimal — no ADRs)
**ADR Decision Summary**: N/A (minimal — no ADRs)
**ADR Version**: N/A (minimal — no ADRs)

**Engine**: Web (React 19 / Vite 8 / TypeScript 6) | **Risk**: NOT ASSESSED (no VERSION.md risk rating)
**Engine Notes**: none (no ADR engine-compatibility analysis at minimal)

**Control Manifest Rules (this layer)**: N/A (minimal — no control manifest)

---

## Acceptance Criteria

- [x] Mốc: 10, 20, 30, 50, 80, 130, 210, 340, 550, 890 liên hệ (mỗi mốc bằng tổng hai mốc trước). Có unit test cho quy tắc.
- [x] Người đã vượt mốc mới (ví dụ 43 liên hệ: 20 và 30) nhận các huy hiệu đó như mọi huy hiệu mới.
- [x] Bảng mốc vừa màn 320px.

## Files

- `src/content/badges.json` (`contacts.thresholds`)
- `tests/unit/badges/badges.test.ts` (1 test added, seen failing first; catalog count 150 → 154)
- `production/qa/evidence/story-082-contacts-fibonacci/`

## Completion Notes
**Completed**: 2026-11-28
**Criteria**: 3/3 passing (none deferred)
**Deviations**: Advisory: the catalog now has 154 badges, not 150
**Test Evidence**: unit test above; badge dialog at 390 and 320px; full suite 873 passing
**Reviewed by**: self, no independent review
