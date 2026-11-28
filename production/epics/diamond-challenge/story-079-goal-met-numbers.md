# Story 079: Thẻ Đã đạt mục tiêu vẫn hiện số hôm nay

> **Epic**: diamond-challenge
> **Status**: Complete
> **Layer**: Feature
> **Type**: UI
> **Estimate**: XS
> **Manifest Version**: N/A (minimal — no control manifest)
> **Last Updated**: 2026-11-28

## Context

**GDD**: `design/game-brief.md` (Mục tiêu ngày; story 062)
**Requirement**: Phản hồi 2026-11-28: khi đã đạt mục tiêu vẫn hiện tiến độ thực tế / mục tiêu. Phương án B (thanh + một dòng), chữ "XP 85/30 · Học 2/1 · Làm 4/2".

**ADR Governing Implementation**: N/A (minimal — no ADRs)
**ADR Decision Summary**: N/A (minimal — no ADRs)
**ADR Version**: N/A (minimal — no ADRs)

**Engine**: Web (React 19 / Vite 8 / TypeScript 6) | **Risk**: NOT ASSESSED (no VERSION.md risk rating)
**Engine Notes**: none (no ADR engine-compatibility analysis at minimal)

**Control Manifest Rules (this layer)**: N/A (minimal — no control manifest)

---

## Acceptance Criteria

- [x] Thẻ "Đã đạt mục tiêu hôm nay!" có thanh xanh đầy và dòng "XP x/y · Học a/b · Làm c/d" với số thực tế (không cắt ở mục tiêu); phần cần 0 thì không hiện.
- [x] Có unit test cho dòng số.
- [x] 390 và 320px không tràn ngang, dòng số không bị ngắt ở 320px.

## Files

- `src/ui/strings.ts` (`goalMetSummary`, `goalMetLessons`, `goalMetTasks`), `src/ui/screens/today-screen.tsx` (GoalMetCard), `src/ui/styles.css`
- `tests/unit/goal/goal-met-summary.test.ts` (2 tests, seen failing first)
- `production/qa/evidence/story-079-080/` (`*-0-goal-met.png`)

## Completion Notes
**Completed**: 2026-11-28
**Criteria**: 3/3 passing (none deferred)
**Deviations**: None
**Test Evidence**: unit tests above; goal-met card at 390 and 320px; full suite 872 passing
**Reviewed by**: self, no independent review
