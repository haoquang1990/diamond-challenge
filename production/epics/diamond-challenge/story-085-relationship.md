# Story 085: Hoạt động "Nâng cấp MQH"

> **Epic**: diamond-challenge
> **Status**: Complete
> **Layer**: Feature
> **Type**: UI
> **Estimate**: S
> **Manifest Version**: N/A (minimal — no control manifest)
> **Last Updated**: 2026-11-29

## Context

**GDD**: `design/game-brief.md` (Hoạt động; stories 040, 051)
**Requirement**: Phản hồi 2026-11-29: thêm hoạt động nâng cấp mối quan hệ (gặp, cà phê, quà, chúc mừng, giúp đỡ). Phương án A, tên "Nâng cấp MQH", +8 XP. Mockup đã duyệt.

**ADR Governing Implementation**: N/A (minimal — no ADRs)
**ADR Decision Summary**: N/A (minimal — no ADRs)
**ADR Version**: N/A (minimal — no ADRs)

**Engine**: Web (React 19 / Vite 8 / TypeScript 6) | **Risk**: NOT ASSESSED (no VERSION.md risk rating)
**Engine Notes**: none (no ADR engine-compatibility analysis at minimal)

**Control Manifest Rules (this layer)**: N/A (minimal — no control manifest)

---

## Acceptance Criteria

- [x] "Nâng cấp MQH +8 XP" ngay sau Liên hệ trong danh sách Hoạt động; lặp lại được; tính là Việc làm.
- [x] Màn ghi có "Đã làm gì để thân hơn?" với ☕ Cà phê, ăn uống · 🎁 Tặng quà · 🎉 Chúc mừng · 🤝 Giúp đỡ · 💬 Tâm sự · ✏️ Khác (chọn một, không bắt buộc); lựa chọn lưu trước ghi chú ("🎁 Tặng quà · …") và hiện trong Lịch sử; chung giới hạn độ dài ghi chú. Lựa chọn và câu hỏi ở config.
- [x] Huy hiệu "Nâng cấp MQH" 1, 2, 3, 5, 10, 20, 30, 50, 100, 200.
- [x] Có unit test; 390 và 320px không tràn.

## Files

- `src/config/game-config.json` (`personTasks` relationship), `src/content/badges.json` (task-relationship), `src/domain/people.ts` (`quickNotes`, `quickNotesPrompt`), `src/ui/people-helpers.ts` (`composeActivityNote`), `src/ui/screens/person-form.tsx` (ActivityDialog), `src/ui/styles.css`
- `tests/unit/relationship/relationship-task.test.ts` (4 tests, seen failing first); task and badge counts in `people-tasks.test.ts`, `badges.test.ts`
- `production/qa/evidence/story-085-relationship/`

## Completion Notes
**Completed**: 2026-11-29
**Criteria**: 4/4 passing (none deferred)
**Deviations**: None
**Test Evidence**: unit tests above; task list, form, toast and Lịch sử at 390 and 320px; full suite 880 passing
**Reviewed by**: self, no independent review
