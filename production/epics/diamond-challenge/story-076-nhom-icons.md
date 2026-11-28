# Story 076: Ký hiệu sau tên và ⏳ sắp mất chuỗi trong Nhóm

> **Epic**: diamond-challenge
> **Status**: Complete
> **Layer**: Feature
> **Type**: UI
> **Estimate**: S
> **Manifest Version**: N/A (minimal — no control manifest)
> **Last Updated**: 2026-11-28

## Context

**GDD**: `design/game-brief.md` (Nhóm; stories 070–071)
**Requirement**: Phản hồi 2026-11-28: bỏ ô tròn chữ cái; sau tên là ♥ vợ/chồng, ✨ tuyến trên, vòng tròn số 1 cho F1, bạn bè không có ký hiệu; "sắp mất chuỗi" thành ⏳ sau 🔥. Mockup đã duyệt.

**ADR Governing Implementation**: N/A (minimal — no ADRs)
**ADR Decision Summary**: N/A (minimal — no ADRs)
**ADR Version**: N/A (minimal — no ADRs)

**Engine**: Web (React 19 / Vite 8 / TypeScript 6) | **Risk**: NOT ASSESSED (no VERSION.md risk rating)
**Engine Notes**: none (no ADR engine-compatibility analysis at minimal)

**Control Manifest Rules (this layer)**: N/A (minimal — no control manifest)

---

## Acceptance Criteria

- [x] Thẻ Nhóm ở Hôm nay và trang Nhóm không còn ô tròn chữ cái; thẻ tóm tắt bằng "x/y người đã đạt mục tiêu hôm nay" và thanh tiến độ.
- [x] Sau tên: ♥ vợ/chồng, ✨ tuyến trên, vòng tròn số 1 cho F1, bạn bè không có ký hiệu; bỏ nhãn chữ.
- [x] ⏳ sau 🔥 khi chuỗi ≥ 1, hôm nay chưa đạt và giờ địa phương từ 18:00 (config `nhomCard.streakRiskFromHour`); thay chữ "sắp mất chuỗi". Trước giờ đó không hiện.
- [x] Thẻ xếp: sắp mất chuỗi trước, rồi vợ/chồng, F1, tuyến trên, bạn bè.
- [x] Có unit test cho quy tắc ⏳.
- [x] 390 và 320px không tràn ngang.

## Files

- `src/data/nhom-service.ts` (`streakAtRisk`), `src/ui/screens/nhom-panel.tsx` (PersonRow icons, ⏳, card bar), `src/ui/screens/group-screen.tsx` (no avatars), `src/ui/styles.css`, `src/config/game-config.json` (`streakRiskFromHour`; `avatarsShown` removed)
- `tests/unit/nhom/nhom.test.ts` (1 test, seen failing first)
- `production/qa/evidence/story-076-nhom-icons/`

## Completion Notes
**Completed**: 2026-11-28
**Criteria**: 6/6 passing (none deferred)
**Deviations**: None
**Test Evidence**: unit test above; card and page at 390 and 320px (Asia/Ho_Chi_Minh, after 18:00); before 18:00 checked to show no ⏳; full suite 866 passing
**Reviewed by**: self, no independent review
