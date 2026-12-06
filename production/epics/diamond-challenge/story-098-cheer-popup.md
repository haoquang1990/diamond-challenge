# Story 098: Popup cổ vũ gọn, vừa một màn hình

> **Epic**: diamond-challenge
> **Status**: Complete
> **Layer**: Feature
> **Type**: UI
> **Estimate**: S
> **Manifest Version**: N/A (minimal — no control manifest)
> **Last Updated**: 2026-12-05

## Context

**GDD**: `design/game-brief.md` (Nhóm; stories 070, 080)
**Requirement**: Phản hồi 2026-12-05: căn để cả popup cổ vũ vừa màn hình (nút Câu khác thành icon, bỏ dòng "Bạn được +5 XP…"). Mockup bản gọn đã duyệt; không thêm "chạm là gửi".

**ADR Governing Implementation**: N/A (minimal — no ADRs)
**ADR Decision Summary**: N/A (minimal — no ADRs)
**ADR Version**: N/A (minimal — no ADRs)

**Engine**: Web (React 19 / Vite 8 / TypeScript 6) | **Risk**: NOT ASSESSED (no VERSION.md risk rating)
**Engine Notes**: none (no ADR engine-compatibility analysis at minimal)

**Control Manifest Rules (this layer)**: N/A (minimal — no control manifest)

---

## Acceptance Criteria

- [x] Tiêu đề "Cổ vũ [tên]"; nút ↻ (chỉ icon, nhãn "Câu khác" cho trình đọc màn hình) bên phải "Chọn một lời"; 4 lời (config `cheerPicker.batchSize`).
- [x] Ô tự viết một dòng có chữ gợi ý; bộ đếm chỉ hiện trong 40 ký tự cuối.
- [x] Bỏ dòng XP; nút gửi "Gửi +5 XP" khi hôm nay còn lượt XP, hết lượt thì "Gửi".
- [x] Cả popup vừa màn hình ở 390×844 và 320×568 (iPhone SE). Có unit test.

## Files

- `src/ui/screens/nhom-panel.tsx` (CheerPicker, XP per open), `src/ui/strings.ts` (`cheerSendLabel`, `cheerCounterVisible`), `src/ui/styles.css`, `src/config/game-config.json`
- `tests/unit/nhom/cheer-popup.test.ts` (4 tests, seen failing first)
- `production/qa/evidence/story-098-cheer-popup/`

## Completion Notes
**Completed**: 2026-12-05
**Criteria**: 4/4 passing (none deferred)
**Deviations**: None
**Test Evidence**: unit tests above; popup at 390×844 and 320×568 fully on screen, ↻ gives 4 new lines, counter at 170/200; full suite 923 passing
**Reviewed by**: self, no independent review
