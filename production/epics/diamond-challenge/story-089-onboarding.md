# Story 089: Thẻ "Bắt đầu với Diamond"

> **Epic**: diamond-challenge
> **Status**: Complete
> **Layer**: Feature
> **Type**: UI
> **Estimate**: M
> **Manifest Version**: N/A (minimal — no control manifest)
> **Last Updated**: 2026-11-29

## Context

**GDD**: `design/game-brief.md` (Hôm nay; người mới)
**Requirement**: Phản hồi 2026-11-29: hướng dẫn người mới kích hoạt các tính năng. Chốt: 5 bước (cài app, bật thông báo, thêm 3 người, hoạt động đầu tiên, bài học đầu tiên), mỗi bước +10 XP, xong cả 5 nhận huy hiệu "Khởi đầu vững vàng", người đang dùng còn thiếu bước cũng thấy; lời chào gộp vào thẻ. Mockup đã duyệt.

**ADR Governing Implementation**: N/A (minimal — no ADRs)
**ADR Decision Summary**: N/A (minimal — no ADRs)
**ADR Version**: N/A (minimal — no ADRs)

**Engine**: Web (React 19 / Vite 8 / TypeScript 6) | **Risk**: NOT ASSESSED (no VERSION.md risk rating)
**Engine Notes**: none (no ADR engine-compatibility analysis at minimal)

**Control Manifest Rules (this layer)**: N/A (minimal — no control manifest)

---

## Acceptance Criteria

- [x] Thẻ dưới Mục tiêu hôm nay: "x/5 bước", thanh tiến độ, câu "Mỗi ngày: 1 bài Học + 1 việc Làm…" (thay thẻ chào mừng cũ), các bước còn thiếu với nút Cài/Bật (Cài đặt), Thêm/Làm (Làm), Học; dòng "✓ Đã xong: … (+N XP)".
- [x] App tự nhận bước đã xong: chạy như app đã cài, máy đang nhận thông báo, ≥ 3 người trong Danh bạ, có hoạt động của mình, có bài học của mình (không tính của vợ/chồng). Bước đã thưởng giữ "xong" ở máy khác.
- [x] Mỗi bước +10 XP đúng một lần (sự kiện `onboarding_step`, đồng bộ theo tài khoản; máy chủ nhận loại này qua migration `20261129070000`); có toast "+10 XP · …".
- [x] Xong cả 5: huy hiệu "Khởi đầu vững vàng" (popup như mọi huy hiệu) và thẻ ẩn.
- [x] Thu gọn / Mở rộng, nhớ theo tài khoản (`onboardingCollapsed`); thu gọn hiện "Tiếp theo: …".
- [x] Có unit test và integration test; 390 và 320px không tràn.

## Files

- `src/domain/onboarding.ts` (new), `src/ui/screens/onboarding-card.tsx` (new), `src/ui/screens/today-screen.tsx`, `src/ui/strings.ts`, `src/ui/achievements-helpers.ts` (toast), `src/ui/styles.css`, `src/data/event-store.ts`, `src/data/progress-sync.ts`, `src/domain/badges.ts` (`onboardingSteps`), `src/content/badges.json`, `src/config/game-config.json` (`onboarding`), `supabase/migrations/20261129070000_onboarding_step.sql`
- `tests/unit/onboarding/onboarding.test.ts` (7 tests), `tests/unit/data/progress-sync.test.ts`, `tests/unit/badges/badges.test.ts`, `tests/integration/supabase/cheer-xp.test.ts` (seen failing first)
- `production/qa/evidence/story-089-onboarding/`

## Completion Notes
**Completed**: 2026-11-29
**Criteria**: 6/6 passing (none deferred)
**Deviations**: Advisory: a member who already did steps gets their XP (+10 each) the first time the card loads; "cài app" and "bật thông báo" are per device until rewarded
**Test Evidence**: tests above; existing account (3/5, +30 XP, collapsed and open), brand-new account (0/5) at 390 and 320px; full suite 896 passing
**Reviewed by**: self, no independent review
