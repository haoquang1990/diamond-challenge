# Story 092: Câu sai được hỏi lại ở cuối bài

> **Epic**: diamond-challenge
> **Status**: Complete
> **Layer**: Feature
> **Type**: UI
> **Estimate**: S
> **Manifest Version**: N/A (minimal — no control manifest)
> **Last Updated**: 2026-12-02

## Context

**GDD**: `design/game-brief.md` (Học; story 005)
**Requirement**: Phản hồi 2026-12-02: học sai thì sao — chọn cách A: câu sai được hỏi lại ở cuối bài cho tới khi đúng, rồi mới xong bài; không trừ điểm; không khoá bài sau; "Hoàn hảo" chỉ khi đúng hết ngay lần đầu.

**ADR Governing Implementation**: N/A (minimal — no ADRs)
**ADR Decision Summary**: N/A (minimal — no ADRs)
**ADR Version**: N/A (minimal — no ADRs)

**Engine**: Web (React 19 / Vite 8 / TypeScript 6) | **Risk**: NOT ASSESSED (no VERSION.md risk rating)
**Engine Notes**: none (no ADR engine-compatibility analysis at minimal)

**Control Manifest Rules (this layer)**: N/A (minimal — no control manifest)

---

## Acceptance Criteria

- [x] Trả lời sai: thông báo "Câu này sẽ được hỏi lại ở cuối bài."; câu đó được thêm vào cuối hàng câu hỏi (cả câu cuối).
- [x] Câu hỏi lại hiện "Ôn lại câu sai" thay cho "Câu x/y"; sai nữa thì hỏi lại tiếp; nút "Hoàn thành" chỉ hiện khi câu cuối đã đúng.
- [x] Bài chỉ được ghi "đã học" (và XP) khi mọi câu đã đúng ít nhất một lần; điểm "Đúng x/y câu" và huy hiệu "Hoàn hảo" tính theo lần trả lời đầu. Không trừ XP, không khoá bài.
- [x] Có unit test cho hàng câu hỏi.

## Files

- `src/domain/lesson.ts` (`firstQueue`, `advanceQueue`), `src/ui/screens/lesson-screen.tsx`, `src/ui/lesson-strings.ts`
- `tests/unit/lesson/retry-queue.test.ts` (3 tests, seen failing first)
- `production/qa/evidence/story-092-lesson-retry/`

## Completion Notes
**Completed**: 2026-12-02
**Criteria**: 4/4 passing (none deferred)
**Deviations**: Advisory: leaving a lesson half-way still saves nothing, as before
**Test Evidence**: unit tests above; a lesson with the first answer wrong, the retry and the result (4/5) at 390 and 320px; full suite 904 passing
**Reviewed by**: self, no independent review
