# UX Spec: Vuốt để quay lại (swipe-back)

> **Status**: Approved (implemented in story 096)
> **Author**: user + ux-designer
> **Last Updated**: 2026-12-05
> **Journey Phase(s)**: mọi giai đoạn (điều hướng chung); no player journey map
> **Platform Target**: Mobile (iPhone PWA đã cài, Android PWA/Chrome), Web; input: Touch (chính), chuột/bàn phím trên máy tính
> **Template**: UX Spec

---

## Purpose & Player Need

- Quay lại trang trước bằng cử chỉ quen tay của điện thoại, không phải với lên nút "‹ Quay lại" ở góc trên (khó với một tay trên máy lớn).
- **Lỗi hiện tại (đã kiểm tra trong code):** app không ghi lịch sử điều hướng (`src/app.tsx` chỉ đổi `tab` trong state, không `history.pushState`). Vì vậy:
  - Android: cử chỉ Back của hệ thống (vuốt mép / nút Back) **thoát luôn app** từ bất kỳ trang con nào.
  - Trình duyệt máy tính: nút Back rời khỏi app.
  - iPhone app đã cài (standalone): iOS không có cử chỉ vuốt quay lại cho web app → chỉ có nút "‹ Quay lại".

## Player Context on Arrival

- Một tay, đang ghi hoạt động / xem Nhóm / chỉnh Cài đặt; muốn về nhanh.
- Đang làm bài học: một cử chỉ vô tình không được làm mất bài.

## Navigation Position

Trang có "‹ Quay lại" (kiểm tra `className="back-button"`) và đích quay về:

| Trang | Quay về |
|---|---|
| Cài đặt | Hôm nay |
| Nhóm | Hôm nay |
| Mã số kép / Thêm người đứng chung | Cài đặt |
| Quản trị | Cài đặt |
| Gộp liên hệ trùng | Làm |
| Chi tiết liên hệ | Danh sách Làm |
| Tạo tài khoản F1 | Chi tiết liên hệ |
| Bài học (đang làm) | Trang Học — **hỏi xác nhận** |

Bốn tab dưới (Hôm nay, Học, Làm, Huy hiệu) là trang gốc: không có vuốt quay lại.

## Entry & Exit Points

- Vào trang con = thêm một bước lịch sử (`history.pushState`); "‹ Quay lại", vuốt mép, Back của Android / trình duyệt đều đi lùi đúng một bước.
- Chuyển tab dưới thay thế bước hiện tại (không chồng lịch sử giữa các tab).
- Ở trang gốc: Back của Android thoát app như bình thường (không chặn).

## Layout Specification

- Vùng bắt cử chỉ: dải 24px sát mép trái màn hình, cao toàn trang (trừ thanh tab dưới).
- Khi kéo: trang hiện tại trượt sang phải theo ngón tay, có bóng đổ mép trái; phía dưới là nền app + nhãn mờ "‹ [tên trang đích]" ở giữa bên trái.

## States & Variants

- **Nghỉ** → **Đang kéo** (trang dịch theo ngón tay) → **Thả**:
  - quá 1/3 bề rộng, hoặc vuốt nhanh (> 0,5 px/ms) → trượt hết ra phải 200ms rồi quay lại trang đích;
  - chưa đủ → bật về chỗ cũ 200ms.
- **Có popup/sheet đang mở**: Back (mọi cách) đóng popup trước, không rời trang.
- **Bài học đang làm**: vuốt hoặc Back mở hộp "Rời bài? Tiến độ bài này sẽ không được lưu." với **Ở lại** (mặc định) / **Rời bài**.
- **Giảm chuyển động** (prefers-reduced-motion): không trượt; thả đủ xa là quay lại ngay.

## Interaction Map

| Cử chỉ / nút | iPhone (đã cài) | iPhone Safari | Android | Máy tính |
|---|---|---|---|---|
| Vuốt từ mép trái | quay lại (app tự làm) | cử chỉ của Safari → lịch sử app | cử chỉ Back hệ thống → lịch sử app | — |
| Back hệ thống / trình duyệt | — | ✓ | ✓ | ✓ |
| "‹ Quay lại" | ✓ | ✓ | ✓ | ✓ |
| Esc | — | — | — | đóng popup / quay lại |

- Cử chỉ tự làm **chỉ bật ở iPhone/iPad app đã cài** (standalone) — nơi hệ thống không có; ở Safari và Android dùng cử chỉ của hệ thống để không tranh nhau.
- Chỉ nhận khi kéo **ngang** là chính (|dx| > |dy|) và bắt đầu trong dải 24px; kéo dọc vẫn cuộn trang.

## Events Fired

- Không có sự kiện log mới; chỉ đổi trang (state + history).

## Transitions & Animations

- Theo ngón tay 1:1; thả: 200ms ease-out; bỏ qua khi giảm chuyển động.

## Input Method Completeness Checklist

- [x] Touch: vuốt mép (iPhone đã cài), Back hệ thống (Android), nút "‹ Quay lại".
- [x] Chuột/bàn phím: nút Back trình duyệt, nút "‹ Quay lại", Esc.
- [x] Gamepad: không áp dụng (`gamepad_support: None`).

## Accessibility

- Nút "‹ Quay lại" giữ nguyên (cử chỉ chỉ là lối tắt, không phải cách duy nhất).
- Trình đọc màn hình: không đổi; vùng bắt cử chỉ không có nội dung.
- Tôn trọng giảm chuyển động.

## Localization Considerations

- Chuỗi mới: "Rời bài?", "Tiến độ bài này sẽ không được lưu.", "Ở lại", "Rời bài".

## Acceptance Criteria

- [x] Android: từ mọi trang con, Back hệ thống quay về đúng trang đích trong bảng; ở trang gốc thì thoát app.
- [x] Trình duyệt: nút Back/Forward đi đúng trang; tải lại trang vẫn mở được app.
- [x] iPhone app đã cài: vuốt từ mép trái quay lại; kéo chưa đủ thì bật về; kéo dọc vẫn cuộn.
- [x] Popup đang mở: Back/vuốt đóng popup trước.
- [x] Đang làm bài: hỏi "Rời bài?"; "Ở lại" giữ nguyên câu đang làm.
- [x] Giảm chuyển động: không có hiệu ứng trượt.

## Open Questions

- Player journey map chưa có (`design/player-journey.md`).
- Đã chốt 2026-12-05: phía dưới khi kéo là nền + nhãn "‹ tên trang" (không giữ trang trước); vuốt chỉ ở trang con và popup, không vuốt chuyển tab.
