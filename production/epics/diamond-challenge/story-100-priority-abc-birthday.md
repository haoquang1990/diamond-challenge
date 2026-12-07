# Story 100: Ưu tiên A/B/C và ngày sinh của liên hệ

> **Epic**: diamond-challenge
> **Status**: Complete
> **Layer**: Feature
> **Type**: UI
> **Estimate**: M
> **Manifest Version**: N/A (minimal — no control manifest)
> **Last Updated**: 2026-12-07

## Context

**GDD**: `design/game-brief.md` (Làm / danh bạ; stories 099; bài "Bảng danh sách ứng viên")
**Requirement**: Phản hồi 2026-12-07: người được ưu tiên theo mức A/B/C như bài học; thêm ngày sinh. Mockup đã duyệt; trong chi tiết, nhãn "Ưu tiên" cùng hàng với A B C.

**ADR Governing Implementation**: N/A (minimal — no ADRs)
**ADR Decision Summary**: N/A (minimal — no ADRs)
**ADR Version**: N/A (minimal — no ADRs)

**Engine**: Web (React 19 / Vite 8 / TypeScript 6) | **Risk**: NOT ASSESSED (no VERSION.md risk rating)
**Engine Notes**: none (no ADR engine-compatibility analysis at minimal)

**Control Manifest Rules (this layer)**: N/A (minimal — no control manifest)

---

## Acceptance Criteria

- [x] Mức ưu tiên A/B/C riêng từng tài khoản (`settings_changed {priorityPerson:{personId, level}}`, đồng bộ); ★ cũ đọc là A.
- [x] Chi tiết: "Ưu tiên [A][B][C]" cùng hàng, chạm lại để bỏ. Form Thêm người có hàng A/B/C (không bắt buộc).
- [x] Danh sách: nhãn chữ sau tên; thứ tự A → B → C → chưa xếp; bộ lọc "Ưu tiên A/B/C (n)".
- [x] Ngày sinh (ngày, tháng, năm không bắt buộc) trong form Thêm và Sửa, lưu trên liên hệ (cả nhà thấy); ngày không có thật bị từ chối.
- [x] Chi tiết hiện "🎂 10/12/1985 · còn 3 ngày"; danh sách có 🎂 vào đúng ngày; Hôm nay có thẻ "Sinh nhật sắp tới" (config `birthdays.remindDays` = 7), chạm một dòng mở liên hệ.
- [x] Sửa lỗi: máy chủ nhận `onboardingCollapsed` và `priorityPerson` (trước đó một dòng như vậy chặn mọi đồng bộ tiến độ của tài khoản); có test kiểm mọi khoá cài đặt đồng bộ.
- [x] Vừa màn hình 390 và 320. Có unit test.

## Files

- `src/domain/birthday.ts` (new), `src/domain/people.ts` (`birthday` on Person)
- `src/ui/people-helpers.ts` (`readPriorityLevels`, `pinPriority`, filters `prioA/B/C`), `src/ui/screens/person-form.tsx` (`PriorityPicker`, `PriorityBadge`, `BirthdayInput`), `src/ui/screens/people-screen.tsx`, `src/ui/screens/today-screen.tsx` (BirthdayCard), `src/app.tsx`, `src/ui/strings.ts`, `src/ui/styles.css`, `src/config/game-config.json`
- `supabase/migrations/20261207000000_settings_keys_onboarding_priority.sql`
- `tests/unit/people/birthday.test.ts` (7), `tests/unit/people-ui/priority.test.ts` (7), `tests/integration/supabase/personal-events-rls.test.ts` (guard per synced key, seen failing first)
- `production/qa/evidence/story-100-priority-abc-birthday/`

## Completion Notes
**Completed**: 2026-12-07
**Criteria**: 7/7 passing (none deferred)
**Deviations**: Ưu tiên chọn ngay trong chi tiết (không lặp lại trong popup Sửa).
**Test Evidence**: unit/integration tests above; Hôm nay card, detail, edit, list, filter, create form at 390 and 320; the new contact's birthday reached the server; 31/2 refused; full suite 945 passing
**Reviewed by**: self, no independent review
