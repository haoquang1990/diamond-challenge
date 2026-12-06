# Story 099: Đánh dấu ưu tiên ★ và form tạo giống form sửa

> **Epic**: diamond-challenge
> **Status**: Complete
> **Layer**: Feature
> **Type**: UI
> **Estimate**: S
> **Manifest Version**: N/A (minimal — no control manifest)
> **Last Updated**: 2026-12-06

## Context

**GDD**: `design/game-brief.md` (Làm / danh bạ; stories 041, 087)
**Requirement**: Phản hồi 2026-12-06: cách đánh dấu người đang ưu tiên (chọn A: ★ mỗi liên hệ, riêng từng tài khoản, không giới hạn; mockup đã duyệt). "Lúc tạo có các thông tin đồng bộ với sửa": form Thêm người có Phụ trách và ★.

**ADR Governing Implementation**: N/A (minimal — no ADRs)
**ADR Decision Summary**: N/A (minimal — no ADRs)
**ADR Version**: N/A (minimal — no ADRs)

**Engine**: Web (React 19 / Vite 8 / TypeScript 6) | **Risk**: NOT ASSESSED (no VERSION.md risk rating)
**Engine Notes**: none (no ADR engine-compatibility analysis at minimal)

**Control Manifest Rules (this layer)**: N/A (minimal — no control manifest)

---

## Acceptance Criteria

- [x] Nút ★ trong chi tiết liên hệ bật/tắt ưu tiên; ghi `settings_changed {priorityPerson:{personId,on}}`, đồng bộ qua personal_events (riêng tài khoản, vợ/chồng không thấy ★ của nhau).
- [x] Danh sách Làm: ★ vàng sau tên; người có ★ lên đầu (giữ thứ tự sắp xếp trong nhóm); bộ lọc "★ Ưu tiên (n)".
- [x] Form Thêm người có Phụ trách (Tôi / vợ-chồng / Cả hai, khi có hộ) và nút "Đánh dấu ưu tiên", như form sửa.
- [x] Vừa màn hình 390 và 320. Có unit test.

## Files

- `src/ui/people-helpers.ts` (`readPriorityPeople`, `buildPriorityChange`, `pinPriority`, `newPersonExtras`, filter 'priority'), `src/data/progress-sync.ts` (`priorityPerson` synced)
- `src/ui/screens/people-screen.tsx`, `src/ui/screens/person-form.tsx` (★ button, AddPersonForm owner + ★), `src/ui/strings.ts`, `src/ui/styles.css`
- `tests/unit/people-ui/priority.test.ts` (6 tests, seen failing first); `tests/unit/people/no-archive.test.ts`, `tests/unit/people-ui/contacts-helpers.test.ts` updated
- `production/qa/evidence/story-099-priority/`

## Completion Notes
**Completed**: 2026-12-06
**Criteria**: 4/4 passing (none deferred)
**Deviations**: None
**Test Evidence**: unit tests above; list, filter, detail and create form at 390 and 320; full suite 929 passing
**Reviewed by**: self, no independent review
