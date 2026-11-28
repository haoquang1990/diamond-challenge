# Story 077: Vợ/chồng trong xếp hạng tuần

> **Epic**: diamond-challenge
> **Status**: Complete
> **Layer**: Feature
> **Type**: UI
> **Estimate**: XS
> **Manifest Version**: N/A (minimal — no control manifest)
> **Last Updated**: 2026-11-28

## Context

**GDD**: `design/game-brief.md` (Nhóm; story 071)
**Requirement**: Phản hồi 2026-11-28: xếp hạng tuần có cả vợ/chồng; tuyến trên vẫn không vào bảng.

**ADR Governing Implementation**: N/A (minimal — no ADRs)
**ADR Decision Summary**: N/A (minimal — no ADRs)
**ADR Version**: N/A (minimal — no ADRs)

**Engine**: Web (React 19 / Vite 8 / TypeScript 6) | **Risk**: NOT ASSESSED (no VERSION.md risk rating)
**Engine Notes**: none (no ADR engine-compatibility analysis at minimal)

**Control Manifest Rules (this layer)**: N/A (minimal — no control manifest)

---

## Acceptance Criteria

- [x] Xếp hạng tuần gồm tôi, vợ/chồng, bạn bè và F1 theo XP từ thứ Hai; tuyến trên không có.
- [x] Tên vợ/chồng trong bảng có ♥ phía sau; chú thích "Gồm bạn, vợ/chồng, bạn bè và tuyến dưới".
- [x] "#N tuần này · còn … XP để vượt …" trên thẻ Hôm nay tính cả vợ/chồng.
- [x] Unit test cập nhật (thấy sai trước).
- [x] 390 và 320px không tràn ngang.

## Files

- `src/data/nhom-service.ts` (`weeklyRanking`), `src/ui/screens/nhom-panel.tsx` (RankingSection ♥), `src/ui/strings.ts` (`nhomRankNote`), `src/ui/styles.css`
- `tests/unit/nhom/ranking.test.ts` (2 tests changed, seen failing first)
- `production/qa/evidence/story-077-rank-spouse/`

## Completion Notes
**Completed**: 2026-11-28
**Criteria**: 5/5 passing (none deferred)
**Deviations**: None
**Test Evidence**: unit tests above; Nhóm page and card at 390 and 320px; full suite 866 passing
**Reviewed by**: self, no independent review
