# Story 087: Ghi rõ "Chưa kích hoạt" trong Nhóm và ô NPP F1

> **Epic**: diamond-challenge
> **Status**: Complete
> **Layer**: Feature
> **Type**: UI
> **Estimate**: S
> **Manifest Version**: N/A (minimal — no control manifest)
> **Last Updated**: 2026-11-29

## Context

**GDD**: `design/game-brief.md` (Nhóm; stories 048, 060, 070)
**Requirement**: Phản hồi 2026-11-29: ai chưa kích hoạt tài khoản thì ghi chú để biết; trong ô NPP F1, chưa kích hoạt thì "Chưa có số liệu" và "Chưa hoạt động lần nào" là thừa, chỉ để một dòng.

**ADR Governing Implementation**: N/A (minimal — no ADRs)
**ADR Decision Summary**: N/A (minimal — no ADRs)
**ADR Version**: N/A (minimal — no ADRs)

**Engine**: Web (React 19 / Vite 8 / TypeScript 6) | **Risk**: NOT ASSESSED (no VERSION.md risk rating)
**Engine Notes**: none (no ADR engine-compatibility analysis at minimal)

**Control Manifest Rules (this layer)**: N/A (minimal — no control manifest)

---

## Acceptance Criteria

- [x] Thẻ Nhóm và trang Nhóm: tài khoản F1 chưa kích hoạt có nhãn "Chưa kích hoạt" (thay cho "Chưa có số liệu"); xếp sau cùng trong "Chưa đạt hôm nay" vì họ chưa xem được lời cổ vũ.
- [x] Ô NPP F1 của liên hệ: khi chưa ai trong hộ kích hoạt, chỉ còn dòng tài khoản với "Chưa kích hoạt" và "Cấp lại mật khẩu tạm"; bỏ "Chưa có số liệu", "Chưa hoạt động lần nào", giờ cập nhật.
- [x] Trạng thái lấy từ `f1_member_activation()` (chỉ F1 trực tiếp, như máy chủ cho phép); không thay đổi máy chủ.
- [x] Có unit test.

## Files

- `src/data/nhom-service.ts` (`activated`, `applyActivation`, order), `src/ui/group-helpers.ts` (`householdNeverActivated`), `src/ui/screens/nhom-panel.tsx`, `src/ui/screens/f1-household-box.tsx`, `src/ui/styles.css`
- `tests/unit/people-ui/not-activated.test.ts` (3 tests, seen failing first)
- `production/qa/evidence/story-087-not-activated/`

## Completion Notes
**Completed**: 2026-11-29
**Criteria**: 4/4 passing (none deferred)
**Deviations**: Advisory: a spouse's activation is not known (the server tells it for direct F1 only)
**Test Evidence**: unit tests above; Hôm nay card, Nhóm page and NPP F1 box at 390 and 320px; full suite 885 passing
**Reviewed by**: self, no independent review
