# Story 075: Nút Gọi / Nhắn tin / Zalo và gợi ý ghi Liên hệ

> **Epic**: diamond-challenge
> **Status**: Complete
> **Layer**: Feature
> **Type**: UI
> **Estimate**: S
> **Manifest Version**: N/A (minimal — no control manifest)
> **Last Updated**: 2026-11-28

## Context

**GDD**: `design/game-brief.md` (Danh bạ, Hoạt động; story 051)
**Requirement**: Phản hồi 2026-11-28: trong chi tiết liên hệ có nút gọi điện, nhắn tin, Zalo; quay lại app thì hiện popup gợi ý ghi Liên hệ (không tự ghi). Nút gợi ý ghi là "Ghi". Mockup đã duyệt.

**ADR Governing Implementation**: N/A (minimal — no ADRs)
**ADR Decision Summary**: N/A (minimal — no ADRs)
**ADR Version**: N/A (minimal — no ADRs)

**Engine**: Web (React 19 / Vite 8 / TypeScript 6) | **Risk**: NOT ASSESSED (no VERSION.md risk rating)
**Engine Notes**: none (no ADR engine-compatibility analysis at minimal)

**Control Manifest Rules (this layer)**: N/A (minimal — no control manifest)

---

## Acceptance Criteria

- [x] Liên hệ có số điện thoại: hàng 3 nút Gọi (`tel:`), Nhắn tin (`sms:`), Zalo (`zalo.me/0…` cho số Việt Nam, số quốc tế cho nước khác) dưới số điện thoại; không có số thì không hiện.
- [x] Bấm một nút rồi rời app và quay lại trong 2 giờ (config `contactSuggest.maxMinutes`): popup "Vừa liên hệ …? Bạn vừa mở … lúc …" với Không / Ghi. Không rời app thì không hỏi.
- [x] "Ghi" mở sẵn hoạt động Liên hệ để thêm ghi chú và xác nhận; không có gì được ghi trước khi xác nhận. "Không" đóng popup.
- [x] Có unit test cho link và quy tắc hỏi.
- [x] 390 và 320px không tràn ngang; 3 nút vừa một hàng.

## Files

- `src/ui/people-helpers.ts` (`contactLinks`, `shouldSuggestContact`), `src/ui/screens/person-form.tsx` (`ContactIcon`, buttons, popup), `src/ui/strings.ts`, `src/ui/styles.css`, `src/config/game-config.json` (`contactSuggest`)
- `tests/unit/people-ui/contact-links.test.ts` (6 tests, seen failing first)
- `production/qa/evidence/story-075-contact-actions/`

## Completion Notes
**Completed**: 2026-11-28
**Criteria**: 5/5 passing (none deferred)
**Deviations**: Advisory: leaving and coming back is read from the page visibility; whether the call or chat happened cannot be known by a web app
**Test Evidence**: unit tests above; screenshots of the buttons, the popup and the Liên hệ form at 390 and 320px; full suite passing
**Reviewed by**: self, no independent review
