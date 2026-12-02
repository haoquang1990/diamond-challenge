# Story 091: Icon riêng cho huy hiệu chặng, nút ✕ ô tìm kiếm, Demo chọn nhiều, Học mở danh sách

> **Epic**: diamond-challenge
> **Status**: Complete
> **Layer**: Feature
> **Type**: UI
> **Estimate**: S
> **Manifest Version**: N/A (minimal — no control manifest)
> **Last Updated**: 2026-12-02

## Context

**GDD**: `design/game-brief.md` (Huy hiệu, Danh bạ, Hoạt động, Hôm nay)
**Requirement**: Phản hồi 2026-12-02: mỗi huy hiệu một icon (các "Xong chặng" đều là lá cờ); thêm dấu x nhỏ để xoá hết chữ tìm kiếm; Demo chọn được nhiều một lần; "Học" từ Hôm nay mở danh sách bài ở vị trí hiện tại, không vào bài luôn.

**ADR Governing Implementation**: N/A (minimal — no ADRs)
**ADR Decision Summary**: N/A (minimal — no ADRs)
**ADR Version**: N/A (minimal — no ADRs)

**Engine**: Web (React 19 / Vite 8 / TypeScript 6) | **Risk**: NOT ASSESSED (no VERSION.md risk rating)
**Engine Notes**: none (no ADR engine-compatibility analysis at minimal)

**Control Manifest Rules (this layer)**: N/A (minimal — no control manifest)

---

## Acceptance Criteria

- [x] Mỗi huy hiệu "Xong chặng …" dùng icon của chặng đó (lá cờ chỉ khi chặng không có icon); các icon chặng khác nhau.
- [x] Ô tìm kiếm ở Làm có ✕ khi có chữ; bấm là xoá hết và giữ con trỏ trong ô; ✕ của trình duyệt bị ẩn.
- [x] Demo cho chọn nhiều sản phẩm ("· chọn được nhiều"); lưu "💧 Máy lọc nước, 🦴 Canxi · ghi chú"; Nâng cấp MQH vẫn chọn một (config `quickNotesMulti`).
- [x] "Học" trên thẻ Mục tiêu mở trang Học, trang tự cuộn tới bài "Học tiếp"; không vào thẳng bài.
- [x] Có unit test; 390 và 320px không tràn.

## Files

- `src/domain/badges.ts`, `src/ui/screens/people-screen.tsx`, `src/ui/screens/person-form.tsx`, `src/ui/screens/today-screen.tsx`, `src/ui/people-helpers.ts` (`composeActivityNote` takes a list), `src/domain/people.ts` (`quickNotesMulti`), `src/config/game-config.json`, `src/ui/strings.ts`, `src/ui/styles.css`
- `tests/unit/badges/badges.test.ts`, `tests/unit/relationship/relationship-task.test.ts` (seen failing first)
- `production/qa/evidence/story-091-icons-search-demo/`

## Completion Notes
**Completed**: 2026-12-02
**Criteria**: 5/5 passing (none deferred)
**Deviations**: Advisory: about 20 other badge pairs still share an icon (e.g. Liên hệ and "Xong chặng Gọi điện hẹn gặp"); making every card unique needs new icons
**Test Evidence**: unit tests above; Học path from Hôm nay, stage badges, search with ✕ and after clearing, Demo with two products and Lịch sử at 390 and 320px; full suite 901 passing
**Reviewed by**: self, no independent review
