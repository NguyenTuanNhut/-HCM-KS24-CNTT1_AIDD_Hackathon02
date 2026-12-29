# Kế hoạch triển khai `lenshub-rental`

**Đặc tả:** `docs/spec.md`

## Bước 1: Hoàn thiện Backend 4.1 (lọc ngày, lọc loại, nhận máy)
- **Tệp:** `RentalController.java`, `RentalService.java`
- **Công việc:**
  - Sửa `listRentals` để kiểm `parseStrictDate` cho `date`, hỗ trợ `category` (`CAMERA` | `LENS`), lọc `startDate <= date <= endDate`.
  - Thêm `GET /api/rentals/{id}` trả về `rental` và `history`.
  - Thêm `POST /api/rentals/{id}/pickup` kiểm `404`, trạng thái `RESERVED` (`409`), trong kỳ thuê (`409`).
- **Kiểm chứng:** `.\gradlew.bat test` và gọi `GET /api/rentals?date=2026-12-22`, `GET /api/rentals?date=2026-13-01`, `POST /api/rentals/1/pickup`, `POST /api/rentals/2/pickup`.

## Bước 2: Hoàn thiện Backend 4.2 (gia hạn và lưu lịch sử MySQL)
- **Tệp:** `ExtensionLog.java`, `ExtensionLogRepository.java`, `ExtendRentalRequest.java`, `RentalController.java`, `RentalService.java`
- **Công việc:**
  - Tạo entity `ExtensionLog` (bảng `extension_logs`) và `ExtensionLogRepository`.
  - Thêm `POST /api/rentals/{id}/extend` kiểm đủ điều kiện: `404`, `newEndDate` hợp lệ (`400`), trạng thái `RESERVED`/`PICKED_UP` (`409`), `1 <= addedDays <= 7` (`400`), chưa quá hạn (`409`), `extensionCount < 2` (`409`), không trùng lịch `[oldEndDate + 1, newEndDate]` (`409`).
  - Tính phí gia hạn: ngày 1–3 giá `100%`, từ ngày 4 giá `80%`. Lưu lịch sử vào `extension_logs`.
- **Kiểm chứng:** Test gia hạn 1–3 ngày, 4–7 ngày, trùng lịch đầu mút, lần 3, quá hạn, ngày sai.

## Bước 3: Hoàn thiện Backend 4.3 (trả máy, quyết toán cọc, báo cáo)
- **Tệp:** `ReturnRentalRequest.java`, `RentalController.java`, `RentalService.java`, `RentalRepository.java`
- **Công việc:**
  - Thêm `POST /api/rentals/{id}/return` kiểm `404`, trạng thái `PICKED_UP` (`409`), `damageFee` là số nguyên `>= 0` (`400`).
  - Tính phí trễ (ngày 1–2 `50%`, ngày 3+ `100%`, trần `deposit`), quyết toán `refundAmount`, `extraCharge`, xử lý trả sớm giữ nguyên `rentalFee`.
  - Thêm `GET /api/rentals/report?from=...&to=...` kiểm `from`/`to` (`400`), tính `returnedCount`, `lateCount`, `lateRate`, `revenue`.
- **Kiểm chứng:** Test trả trễ 1–2 ngày, từ 3 ngày, chạm trần cọc, có `damageFee`, trả sớm, báo cáo khoảng ngày.

## Bước 4: Hoàn thiện Frontend React & kiểm chứng toàn bộ
- **Tệp:** `frontend/src/api/rentalsApi.js`, `frontend/src/App.jsx`, `frontend/src/styles.css`
- **Công việc:**
  - Thêm ô lọc `category`, nút **Nhận máy**, nút/form **Gia hạn**, xem **Lịch sử gia hạn**, nút/form **Trả máy**, và khu vực **Báo cáo trả máy**.
- **Kiểm chứng:** Chạy `npm run build` trong `frontend/` không lỗi; test toàn bộ luồng trên trình duyệt và `curl.exe`, kiểm tra `git diff --stat` và điền `submission.md`.
