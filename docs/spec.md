# Đặc tả nghiệp vụ `lenshub-rental`

## 1. Mục tiêu & Quy ước nền
- Hệ thống quản lý thuê thiết bị chụp ảnh (`CAMERA`, `LENS`) gồm Backend Spring Boot + MySQL và Frontend React.
- `TODAY` đọc từ `LENSHUB_TODAY` (mặc định `2026-12-21`).
- Kỳ thuê tính cả `startDate` và `endDate`. Trùng lịch khi 2 đơn của cùng thiết bị (đều có trạng thái `RESERVED` hoặc `PICKED_UP`) có chung ít nhất 1 ngày.
- Lỗi trả về `{"error": "..."}` với HTTP `400` (tham số/dữ liệu sai), `404` (không tìm thấy đơn), `409` (vi phạm trạng thái/quy tắc).

## 2. Yêu cầu 4.1 — Sửa lỗi lọc ngày, lọc theo loại và nhận máy
- **Lọc theo ngày (`GET /api/rentals?date=YYYY-MM-DD`)**:
  - Sửa điều kiện lọc thành `startDate <= D <= endDate` (bao gồm cả đơn kết thúc đúng ngày `D`, VD ngày `2026-12-22` phải có đơn #3 và #6).
  - Nếu `date` sai định dạng hoặc không có thật (VD `2026-13-01`, `2026-02-30`) → trả `400`.
- **Lọc theo loại (`GET /api/rentals?category=CAMERA|LENS`)**:
  - Lọc theo `device.category`, kết hợp được đồng thời với `status` và `date`.
  - Nếu `category` không thuộc `CAMERA` hoặc `LENS` → trả `400`.
  - Frontend thêm ô chọn loại thiết bị (`Tất cả loại`, `CAMERA`, `LENS`).
- **Nhận máy (`POST /api/rentals/{id}/pickup`)**:
  - Đơn không tồn tại → `404`.
  - Chỉ nhận được đơn `RESERVED`; trạng thái khác (`PICKED_UP`, `RETURNED`, `CANCELLED`) → `409`.
  - Chỉ nhận được khi `startDate <= TODAY <= endDate`; ngoài kỳ thuê → `409`.
  - Hợp lệ → chuyển `status` sang `PICKED_UP`, trả về `{"rental": ...}`.
  - Frontend có nút **Nhận máy** cho đơn `RESERVED` (hoặc hiển thị lỗi rõ ràng khi ngoài kỳ thuê).

## 3. Yêu cầu 4.2 — Gia hạn đơn thuê có tính phí và lưu lịch sử
- **API gia hạn (`POST /api/rentals/{id}/extend`)** với body `{"newEndDate": "YYYY-MM-DD"}`:
  - Đơn không tồn tại → `404`.
  - `newEndDate` thiếu, sai định dạng `YYYY-MM-DD` hoặc không có thật → `400`.
  - Chỉ gia hạn được đơn `RESERVED` hoặc `PICKED_UP`; đơn `RETURNED` hoặc `CANCELLED` → `409`.
  - `newEndDate` phải sau `endDate` hiện tại và `addedDays = newEndDate - endDate` tối đa `7` ngày; vi phạm → `400`.
  - Đơn đã quá hạn (`endDate < TODAY`) → `409`.
  - Số lần gia hạn tối đa `2` lần (`extensionCount >= 2`) → `409`.
  - Trùng lịch: các ngày thêm `[oldEndDate + 1, newEndDate]` không được trùng bất kỳ đơn `RESERVED`/`PICKED_UP` nào khác của cùng thiết bị (kể cả khi đơn khác bắt đầu đúng ngày `newEndDate`) → `409`.
- **Phí gia hạn**:
  - Ngày thêm thứ 1 đến thứ 3: `100%` giá ngày (`dailyRate`).
  - Từ ngày thêm thứ 4 trở đi: `80%` giá ngày (`Math.round(dailyRate * 0.8)` hoặc tính tổng làm tròn đến đồng).
  - Cập nhật `endDate = newEndDate`, `extensionCount += 1`, `extensionFee += fee`.
- **Lưu lịch sử vào MySQL (`extension_logs`) & xem chi tiết (`GET /api/rentals/{id}`)**:
  - Lưu mỗi lần gia hạn vào bảng `extension_logs` (`id`, `rental_id`, `old_end_date`, `new_end_date`, `added_days`, `fee`, `created_at`).
  - Phản hồi `POST /api/rentals/{id}/extend` trả về `rental`, `fee`, `history`.
  - Frontend có nút **Gia hạn** và chỗ xem **Lịch sử gia hạn** của từng đơn, tải lại trang dữ liệu vẫn còn.

## 4. Yêu cầu 4.3 — Trả máy, quyết toán tiền cọc và báo cáo
- **API trả máy (`POST /api/rentals/{id}/return`)** với body tùy chọn `{"damageFee": 0}`:
  - Đơn không tồn tại → `404`.
  - Chỉ trả được đơn `PICKED_UP`; trạng thái khác (`RESERVED`, `RETURNED`, `CANCELLED`) → `409`.
  - `damageFee` không bắt buộc (mặc định `0`), phải là số nguyên `>= 0`; âm hoặc không phải số nguyên → `400`.
  - `lateDays = max(0, TODAY - endDate)`.
  - Phí trễ: ngày trễ 1 và 2 mỗi ngày `50%` giá ngày; từ ngày trễ thứ 3 trở đi mỗi ngày `100%` giá ngày. Tổng `lateFee` không vượt quá `deposit` (`Math.min(rawLateFee, deposit)`).
  - Quyết toán: `totalDue = lateFee + damageFee`; `refundAmount = Math.max(0, deposit - totalDue)`; `extraCharge = Math.max(0, totalDue - deposit)`.
  - Lưu `lateFee`, `damageFee`, `refundAmount`, `extraCharge`, `status = RETURNED`, `returnedDate = TODAY`, trả về `{"rental": ...}`.
  - Sau khi `RETURNED`, mọi thao tác gia hạn hoặc nhận máy trên đơn đó đều trả `409`.
- **Quy tắc tự quyết định cho trường hợp trả máy sớm (`TODAY < endDate`)**:
  - **Câu hỏi:** Khi khách trả máy trước ngày kết thúc (`TODAY < endDate`), có hoàn tiền thuê những ngày chưa dùng không, tính thế nào?
  - **Quyết định:** Không hoàn tiền thuê (`rentalFee`, `extensionFee`) cho những ngày chưa dùng; vẫn quyết toán tiền cọc dựa trên phí hư hỏng (`lateFee = 0`, `refundAmount = max(0, deposit - damageFee)`, `extraCharge = max(0, damageFee - deposit)`).
  - **Lý do:** Thiết bị đã được giữ lịch độc quyền cho khách trong toàn bộ kỳ thuê nên cửa hàng không thể cho thuê lại những ngày đó; tiền cọc chỉ dùng để khấu trừ trễ hạn và hư hỏng.
  - **Ca kiểm chứng:** Đơn #1 (`2026-12-21` → `2026-12-23`, `rentalFee = 900000`, `deposit = 1000000`), sau khi nhận máy ngày `2026-12-21`, trả máy ngay ngày `2026-12-21` với `damageFee = 0` → `status = RETURNED`, `returnedDate = 2026-12-21`, `lateFee = 0`, `refundAmount = 1000000`, `extraCharge = 0`, `rentalFee` giữ nguyên `900000`.
- **Báo cáo trả máy (`GET /api/rentals/report?from=YYYY-MM-DD&to=YYYY-MM-DD`)**:
  - Thiếu `from` hoặc `to`, sai định dạng ngày, hoặc `from > to` → `400`.
  - Tính trên các đơn `RETURNED` có `from <= returnedDate <= to` (gồm hai đầu).
  - Trả về: `returnedCount` (số đơn đã trả), `lateCount` (số đơn có `lateFee > 0` hoặc `returnedDate > endDate`), `lateRate` (tỷ lệ `%` làm tròn nguyên, `0` nếu không có đơn), `revenue` (tổng `rentalFee + extensionFee + lateFee + damageFee`).
  - Frontend có khu vực xem báo cáo theo khoảng ngày.

## 5. Ngoài phạm vi
- Không xây dựng đăng nhập/phân quyền người dùng.
- Không thêm chức năng hủy đơn (`CANCELLED`), sửa thông tin thiết bị hay xuất file Excel/PDF.
