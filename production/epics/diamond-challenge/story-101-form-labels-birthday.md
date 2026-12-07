# Story 101: Form gọn: dấu * cho ô bắt buộc, ngày sinh một ô

> **Epic**: diamond-challenge
> **Status**: Complete
> **Layer**: Feature
> **Type**: UI
> **Estimate**: S
> **Manifest Version**: N/A (minimal — no control manifest)
> **Last Updated**: 2026-12-07

## Context

**GDD**: `design/game-brief.md` (Làm / danh bạ; story 100)
**Requirement**: Phản hồi 2026-12-07: bỏ chữ "(không bắt buộc)", ô bắt buộc có dấu * đỏ; ngày sinh gộp một ô; nhãn giữ ở trên (mockup 320 cho thấy nhãn cùng hàng làm cắt chữ Phụ trách) — duyệt theo đề xuất.

**ADR Governing Implementation**: N/A (minimal — no ADRs)
**ADR Decision Summary**: N/A (minimal — no ADRs)
**ADR Version**: N/A (minimal — no ADRs)

**Engine**: Web (React 19 / Vite 8 / TypeScript 6) | **Risk**: NOT ASSESSED (no VERSION.md risk rating)
**Engine Notes**: none (no ADR engine-compatibility analysis at minimal)

**Control Manifest Rules (this layer)**: N/A (minimal — no control manifest)

---

## Acceptance Criteria

- [x] Không còn chữ "(không bắt buộc)" (Mã số Amway, Ngày sinh, Ưu tiên, Ghi chú hoạt động, Lý do huỷ bảo trợ); "Tên *" với dấu * đỏ trong form Thêm và Sửa.
- [x] Ngày sinh một ô bàn phím số: gõ liền "10121985" thành "10/12/1985"; "1012" thành "10/12" (không năm); ngày không có thật bị báo lỗi; form Sửa hiện lại ngày đã lưu.
- [x] Nhãn giữ ở trên ô; vừa màn hình 390 và 320. Có unit test.

## Files

- `src/domain/birthday.ts` (`formatBirthdayTyping`, `parseBirthdayText`, `birthdayText`), `src/ui/screens/person-form.tsx` (`BirthdayInput` one box, `RequiredMark`), `src/ui/strings.ts`, `src/ui/styles.css`
- `tests/unit/people/birthday.test.ts` (+3, seen failing first)
- `production/qa/evidence/story-101-form-labels-birthday/`

## Completion Notes
**Completed**: 2026-12-07
**Criteria**: 3/3 passing (none deferred)
**Deviations**: None
**Test Evidence**: unit tests above; add form, error and edit popup at 390 and 320; typed "10121985" saved as 10/12/1985; full suite 948 passing
**Reviewed by**: self, no independent review
