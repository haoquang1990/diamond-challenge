# Story 078: Giờ nhắc mặc định 9:00 sáng

> **Epic**: diamond-challenge
> **Status**: Complete
> **Layer**: Feature
> **Type**: Config/Data
> **Estimate**: XS
> **Manifest Version**: N/A (minimal — no control manifest)
> **Last Updated**: 2026-11-28

## Context

**GDD**: `design/game-brief.md` (Nhắc mục tiêu; stories 057–058)
**Requirement**: Phản hồi 2026-11-28: giờ nhắc mặc định 9:00 sáng thay vì 20:00.

**ADR Governing Implementation**: N/A (minimal — no ADRs)
**ADR Decision Summary**: N/A (minimal — no ADRs)
**ADR Version**: N/A (minimal — no ADRs)

**Engine**: Web (React 19 / Vite 8 / TypeScript 6) | **Risk**: NOT ASSESSED (no VERSION.md risk rating)
**Engine Notes**: none (no ADR engine-compatibility analysis at minimal)

**Control Manifest Rules (this layer)**: N/A (minimal — no control manifest)

---

## Acceptance Criteria

- [x] `reminder.defaultTime` là "09:00"; giá trị dự phòng khi config hỏng cũng là 09:00.
- [x] Người chưa từng đặt giờ thấy 09:00 trong Cài đặt › Thông báo và thẻ bật thông báo; người đã đặt giờ giữ nguyên giờ của mình.
- [x] Unit test cập nhật (thấy sai trước).

## Files

- `src/config/game-config.json` (`reminder.defaultTime`), `src/domain/reminders.ts` (fallback)
- `tests/unit/reminders/reminders.test.ts` (5 expectations, seen failing first)
- `production/qa/evidence/story-078-reminder-9am/`

## Completion Notes
**Completed**: 2026-11-28
**Criteria**: 3/3 passing (none deferred)
**Deviations**: Advisory: the column default of `notification_prefs.reminder_time` stays '20:00'; the app always sends the time when the reminder is turned on, so it is not used
**Test Evidence**: unit tests above; Cài đặt › Thông báo at 390 and 320px shows 09:00; full suite 866 passing
**Reviewed by**: self, no independent review
