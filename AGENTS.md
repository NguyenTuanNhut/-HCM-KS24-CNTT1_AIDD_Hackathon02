# Quy ước dự án `lenshub-rental`

## Lệnh chạy & kiểm chứng
- Nạp lại CSDL mẫu (từ `lenshub-rental/`): `Get-Content database/init.sql | mysql -u root -p` (dừng Backend trước khi chạy).
- Chạy Backend (từ `lenshub-rental/backend/`): `.\gradlew.bat bootRun` (cổng `8080`, kiểm tra `GET http://localhost:8080/api/health`).
- Chạy test Backend (từ `lenshub-rental/backend/`): `.\gradlew.bat test`.
- Chạy Frontend (từ `lenshub-rental/frontend/`): `npm install` rồi `npm run dev` (cổng `5173`).
- Build kiểm tra Frontend (từ `lenshub-rental/frontend/`): `npm run build`.

## Cấu trúc thư mục
- `lenshub-rental/database/init.sql` — khởi tạo bảng `devices`, `rentals` và dữ liệu mẫu.
- `lenshub-rental/backend/` — Spring Boot 3 (Java 17), các gói `controller`, `service`, `repository`, `model`, `dto`, `exception`.
- `lenshub-rental/frontend/` — React + Vite (`src/api/rentalsApi.js`, `src/App.jsx`, `src/styles.css`).

## Quy ước code & nghiệp vụ
- Mọi tên tệp, lớp, biến, hàm, bảng, cột mới đặt bằng tiếng Anh có nghĩa.
- Ngày hệ thống lấy qua `rentalService.getToday()` (đọc từ `LENSHUB_TODAY` trong `.env`, mặc định `2026-12-21`), không dùng `LocalDate.now()`.
- Kỳ thuê tính cả ngày đầu và ngày cuối: `days = ChronoUnit.DAYS.between(startDate, endDate) + 1`.
- Chỉ đơn `RESERVED` và `PICKED_UP` giữ thiết bị (kiểm trùng lịch bao gồm cả hai đầu ngày).
- Tiền là số nguyên VND, làm tròn đến đồng.
- Lỗi trả về JSON `{"error": "..."}` qua `ApiException` với mã `400` (dữ liệu sai), `404` (không tìm thấy), `409` (vi phạm trạng thái hoặc quy tắc).

## Không được làm
- Không sửa `sample-agent.diff`, `database/init.sql`, giá trị `LENSHUB_TODAY=2026-12-21` trong `.env`.
- Không commit `.env`, `backend/build/`, `backend/.gradle/`, `frontend/node_modules/`, `frontend/dist/`.
- Không làm hỏng các chức năng đã có sẵn (`GET /api/devices`, `GET /api/rentals`, `POST /api/rentals`).
