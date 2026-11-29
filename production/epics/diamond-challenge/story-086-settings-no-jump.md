# Story 086: Cài đặt không nháy khi mở

> **Epic**: diamond-challenge
> **Status**: Complete
> **Layer**: Feature
> **Type**: UI
> **Estimate**: S
> **Manifest Version**: N/A (minimal — no control manifest)
> **Last Updated**: 2026-11-29

## Context

**GDD**: `design/game-brief.md` (Cài đặt)
**Requirement**: Phản hồi 2026-11-29: trang Cài đặt mở lên khi chưa tải xong nên bị nháy.

**ADR Governing Implementation**: N/A (minimal — no ADRs)
**ADR Decision Summary**: N/A (minimal — no ADRs)
**ADR Version**: N/A (minimal — no ADRs)

**Engine**: Web (React 19 / Vite 8 / TypeScript 6) | **Risk**: NOT ASSESSED (no VERSION.md risk rating)
**Engine Notes**: none (no ADR engine-compatibility analysis at minimal)

**Control Manifest Rules (this layer)**: N/A (minimal — no control manifest)

---

## Acceptance Criteria

- [x] Cài đặt hiện "Đang tải…" rồi hiện cả trang một lần khi các thẻ tải từ máy chủ (Mã số của tôi, Mã số tuyến trên, Chia sẻ với bạn bè, Thông báo, nhắc mục tiêu) đã xong, chậm nhất `settingsRevealMaxMs` (1,5 giây); sau đó không chờ nữa.
- [x] Thẻ "Mã số của tôi" dùng lại dữ liệu lần trước khi mở lại, rồi cập nhật ngầm.
- [x] Đo bằng layout-shift: trước 2 lần giật (0,12 và 0,08); sau 0 lần với mạng 150 ms/lượt; lần mở thứ hai 0 lần cả khi mạng 400 ms/lượt.
- [x] Có unit test cho quy tắc chờ.

## Files

- `src/ui/ready-gate.tsx` (new), `src/ui/screens/settings-screen.tsx`, `src/ui/screens/household-screen.tsx` (signal, cache), `src/ui/screens/upline-request-card.tsx`, `src/ui/screens/friend-share-card.tsx`, `src/ui/screens/push-card.tsx`, `src/ui/styles.css`, `src/config/game-config.json` (`settingsRevealMaxMs`)
- `tests/unit/settings/ready-gate.test.ts` (2 tests, seen failing first)
- `production/qa/evidence/story-086-settings-no-jump/`

## Completion Notes
**Completed**: 2026-11-29
**Criteria**: 4/4 passing (none deferred)
**Deviations**: Advisory: on a very slow network (400 ms a request) the first opening may still grow once after 1,5 s
**Test Evidence**: unit tests above; frame-by-frame capture and layout-shift measurement; loading and loaded at 390 and 320px; full suite 882 passing
**Reviewed by**: self, no independent review
