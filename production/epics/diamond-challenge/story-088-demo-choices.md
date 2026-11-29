# Story 088: Gợi ý nhanh cho Demo, ô Ngày giờ không tràn trên iPhone

> **Epic**: diamond-challenge
> **Status**: Complete
> **Layer**: Feature
> **Type**: UI
> **Estimate**: XS
> **Manifest Version**: N/A (minimal — no control manifest)
> **Last Updated**: 2026-11-29

## Context

**GDD**: `design/game-brief.md` (Hoạt động; story 085)
**Requirement**: Phản hồi 2026-11-29: hoạt động Demo cũng hiện vài gợi ý như Nâng cấp MQH. Ảnh gửi kèm cho thấy ô Ngày giờ trên iPhone tràn ra ngoài khung.

**ADR Governing Implementation**: N/A (minimal — no ADRs)
**ADR Decision Summary**: N/A (minimal — no ADRs)
**ADR Version**: N/A (minimal — no ADRs)

**Engine**: Web (React 19 / Vite 8 / TypeScript 6) | **Risk**: NOT ASSESSED (no VERSION.md risk rating)
**Engine Notes**: none (no ADR engine-compatibility analysis at minimal)

**Control Manifest Rules (this layer)**: N/A (minimal — no control manifest)

---

## Acceptance Criteria

- [x] Demo hỏi "Demo sản phẩm gì?" với 💧 Máy lọc nước · 🌬️ Máy lọc không khí · 🍽️ Nước rửa bát · 🧴 L.O.C · 👕 Nước giặt · 🦴 Canxi · 🍊 Vitamin C · ✏️ Khác (danh sách người dùng chọn, ở config). Có unit test.
- [x] Bộ đếm ký tự tính cả phần gợi ý đã chọn trên tổng giới hạn (ví dụ 43/500).
- [x] Ô Ngày giờ trong các popup hoạt động không còn rộng hơn khung (iOS Safari).

## Files

- `src/config/game-config.json` (demo `quickNotes`), `src/ui/screens/person-form.tsx` (counter), `src/ui/styles.css` (datetime field)
- `tests/unit/relationship/relationship-task.test.ts` (1 test, seen failing first)
- `production/qa/evidence/story-088-demo-choices/`

## Completion Notes
**Completed**: 2026-11-29
**Criteria**: 3/3 passing (none deferred)
**Deviations**: Advisory: the iOS datetime fix is checked in Chromium only; to be confirmed on the phone
**Test Evidence**: unit test above; Demo form, toast and Lịch sử at 390 and 320px; full suite 886 passing
**Reviewed by**: self, no independent review
