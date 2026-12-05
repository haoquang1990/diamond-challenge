# Story 097: Lấy số từ danh bạ máy / dán số

> **Epic**: diamond-challenge
> **Status**: Complete
> **Layer**: Feature
> **Type**: UI
> **Estimate**: S
> **Manifest Version**: N/A (minimal — no control manifest)
> **Last Updated**: 2026-12-05

## Context

**GDD**: `design/game-brief.md` (Danh bạ)
**Requirement**: Phản hồi 2026-12-05: nút copy/load số điện thoại từ danh bạ máy trong trang tạo/sửa liên hệ. Android: chọn từ danh bạ; iPhone (không cho web app đọc danh bạ): dán số. Chốt: một nút chỉ có icon bên phải ô số, không nhãn.

**ADR Governing Implementation**: N/A (minimal — no ADRs)
**ADR Decision Summary**: N/A (minimal — no ADRs)
**ADR Version**: N/A (minimal — no ADRs)

**Engine**: Web (React 19 / Vite 8 / TypeScript 6) | **Risk**: NOT ASSESSED (no VERSION.md risk rating)
**Engine Notes**: none (no ADR engine-compatibility analysis at minimal)

**Control Manifest Rules (this layer)**: N/A (minimal — no control manifest)

---

## Acceptance Criteria

- [x] Bên phải ô số (trang Thêm người và Sửa liên hệ) có nút icon: thẻ danh bạ khi máy cho chọn danh bạ (Android, Contact Picker), bảng kẹp khi chỉ dán được (iPhone); máy không có cả hai thì không có nút. Nhãn cho trình đọc màn hình: "Chọn từ danh bạ" / "Dán số".
- [x] Số lấy về được làm sạch: "+61 412-345-678" → +61 / 412345678; "0912.345.678", "84912345678" → +84 / 912 345 678; tìm số trong chữ dán; không có số thì báo "Không thấy số điện thoại để dán." Có unit test.
- [x] Chọn từ danh bạ ở trang Thêm người điền luôn tên khi ô Tên trống.
- [x] 320px: số đầy đủ không bị che.

## Files

- `src/ui/people-helpers.ts` (`parsePickedPhone`), `src/ui/screens/person-form.tsx` (PhoneInput), `src/ui/strings.ts`, `src/ui/styles.css`
- `tests/unit/people-ui/picked-phone.test.ts` (4 tests, seen failing first)
- `production/qa/evidence/story-097-phone-pick/`

## Completion Notes
**Completed**: 2026-12-05
**Criteria**: 4/4 passing (none deferred)
**Deviations**: Advisory: checked in Chromium with the contacts picker and the clipboard simulated; to be confirmed on a real Android and iPhone
**Test Evidence**: unit tests above; both buttons before and after filling at 390 and 320px; full suite 919 passing
**Reviewed by**: self, no independent review
