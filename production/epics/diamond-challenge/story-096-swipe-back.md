# Story 096: Vuốt / Back để quay lại

> **Epic**: diamond-challenge
> **Status**: Complete
> **Layer**: Feature
> **Type**: UI
> **Estimate**: M
> **Manifest Version**: N/A (minimal — no control manifest)
> **Last Updated**: 2026-12-05

## Context

**GDD**: `design/ux/swipe-back.md` (UX spec, approved)
**Requirement**: Phản hồi 2026-12-05: các trang có "Quay lại" cho vuốt để quay lại. Chốt: lịch sử điều hướng + vuốt mép trái trên iPhone app đã cài; trong bài học hỏi "Rời bài?"; trang trượt theo ngón tay trên nền "‹ tên trang"; chỉ trang con và popup, không vuốt chuyển tab.

**ADR Governing Implementation**: N/A (minimal — no ADRs)
**ADR Decision Summary**: N/A (minimal — no ADRs)
**ADR Version**: N/A (minimal — no ADRs)

**Engine**: Web (React 19 / Vite 8 / TypeScript 6) | **Risk**: NOT ASSESSED (no VERSION.md risk rating)
**Engine Notes**: none (no ADR engine-compatibility analysis at minimal)

**Control Manifest Rules (this layer)**: N/A (minimal — no control manifest)

---

## Acceptance Criteria

See `design/ux/swipe-back.md` › Acceptance Criteria (all checked).

- [x] Back (Android, trình duyệt) từ Cài đặt, Nhóm, Mã số kép, Quản trị, Gộp trùng, chi tiết liên hệ, tạo tài khoản F1 về đúng trang; ở tab gốc để hệ thống xử lý.
- [x] Popup đang mở: Back đóng popup trước.
- [x] Bài học: Back hỏi "Rời bài?" (Ở lại / Rời bài).
- [x] iPhone app đã cài: vuốt từ mép trái (24px) — trang theo ngón tay trên nền "‹ tên trang"; quá 1/3 hoặc vuốt nhanh thì quay lại; ngắn thì bật về; kéo dọc vẫn cuộn; giảm chuyển động thì không trượt. Thông số ở config `swipeBack`.
- [x] Có unit test cho ngăn quay lại và quyết định vuốt.

## Files

- `src/ui/back-stack.ts` (new, pure), `src/ui/use-back.ts` (new), `src/app.tsx`, `src/ui/screens/people-screen.tsx`, `src/ui/screens/person-form.tsx` (Dialog), `src/ui/screens/lesson-screen.tsx`, `src/ui/strings.ts`, `src/ui/styles.css`, `src/config/game-config.json`, `design/ux/swipe-back.md`
- `tests/unit/navigation/back-stack.test.ts` (7 tests, seen failing first)
- `production/qa/evidence/story-096-swipe-back/`

## Completion Notes
**Completed**: 2026-12-05
**Criteria**: 5/5 passing (none deferred)
**Deviations**: Advisory: the edge swipe was checked with synthetic touches in Chromium posing as an iPhone home-screen app; to be confirmed on a real iPhone; the "‹ Rời bài" button still leaves at once (only Back / swipe ask)
**Test Evidence**: unit tests above; browser Back through Cài đặt, a contact with a popup, and a lesson (Ở lại / Rời bài); iPhone edge swipe short / long / vertical with a mid-swipe screenshot at 390 and 320px; full suite 915 passing
**Reviewed by**: self, no independent review
