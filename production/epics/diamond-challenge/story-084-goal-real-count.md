# Story 084: Mục tiêu hôm nay hiện số thật, không cắt ở mục tiêu

> **Epic**: diamond-challenge
> **Status**: Complete
> **Layer**: Feature
> **Type**: UI
> **Estimate**: XS
> **Manifest Version**: N/A (minimal — no control manifest)
> **Last Updated**: 2026-11-29

## Context

**GDD**: `design/game-brief.md` (Mục tiêu ngày; stories 062, 079)
**Requirement**: Phản hồi 2026-11-29: khi chưa đạt mục tiêu ngày, làm 3 việc vẫn hiện "Việc làm 1/1"; phải hiện số thật.

**ADR Governing Implementation**: N/A (minimal — no ADRs)
**ADR Decision Summary**: N/A (minimal — no ADRs)
**ADR Version**: N/A (minimal — no ADRs)

**Engine**: Web (React 19 / Vite 8 / TypeScript 6) | **Risk**: NOT ASSESSED (no VERSION.md risk rating)
**Engine Notes**: none (no ADR engine-compatibility analysis at minimal)

**Control Manifest Rules (this layer)**: N/A (minimal — no control manifest)

---

## Acceptance Criteria

- [x] "Bài học a/b" và "Việc làm c/d" trên thẻ Mục tiêu hôm nay hiện số thật (ví dụ 4/1), như thẻ đã đạt.
- [x] Có unit test (thấy sai trước).

## Files

- `src/ui/strings.ts` (`goalCountLabel`)
- `tests/unit/goal/goal-met-summary.test.ts` (1 test, seen failing first)
- `production/qa/evidence/story-084-goal-real-count/`

## Completion Notes
**Completed**: 2026-11-29
**Criteria**: 2/2 passing (none deferred)
**Deviations**: None
**Test Evidence**: unit test above; goal card with 4 tasks and no lesson at 390 and 320px shows "Việc làm 4/1"; full suite 876 passing
**Reviewed by**: self, no independent review
