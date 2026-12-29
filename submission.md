# PHIẾU NỘP BÀI – HACKATHON 01

- **Mã đề:** 02
- **Họ và tên:** Nguyễn Tuấn Nhựt
- **Lớp:** CNTT1
- **Link repository GitHub:** https://github.com/NguyenTuanNhut/-HCM-KS24-CNTT1_AIDD_Hackathon02
- **Hệ điều hành:** Windows
- **Phiên bản Java, Node.js:** Java 21.0.12.1 (Gradle toolchain Java 17), Node.js v24.18.1

---

## 1. Tài liệu chuẩn bị trước khi giao việc cho agent (mục 4.5)

Ghi đường dẫn các tệp quy ước dự án, đặc tả và kế hoạch trong repository (giảng viên chấm trực tiếp trên các tệp này). Ghi rõ tệp và mục chứa quyết định của bạn về trường hợp trả máy sớm (mục 4.3):

```text
- Quy ước dự án: AGENTS.md
- Đặc tả nghiệp vụ: docs/spec.md
- Kế hoạch triển khai: docs/plan.md
- Quyết định quy tắc trả máy sớm (mục 4.3): docs/spec.md, Mục 4 ("Quy tắc tự quyết định cho trường hợp trả máy sớm (TODAY < endDate)") — không hoàn tiền thuê những ngày chưa dùng, vẫn quyết toán tiền cọc theo phí hư hỏng.
```

---

## 2. Bằng chứng chạy thật – mục 4.1 (Lọc theo ngày, theo loại, nhận máy)

Ghi đầu vào và kết quả chạy thật: ca thành công và ca lỗi (VD: lọc ngày `2026-12-22`, ngày sai, loại sai, nhận máy chưa tới ngày, nhận máy đơn không tồn tại).

```shell
curl.exe -s "http://localhost:8080/api/rentals?date=2026-12-22"
curl.exe -s "http://localhost:8080/api/rentals?status=PICKED_UP&category=LENS&date=2026-12-22"
curl.exe -s "http://localhost:8080/api/rentals?date=2026-13-01"
curl.exe -s "http://localhost:8080/api/rentals?category=TRIPOD"
curl.exe -s -X POST "http://localhost:8080/api/rentals/1/pickup"
curl.exe -s -X POST "http://localhost:8080/api/rentals/2/pickup"
curl.exe -s -X POST "http://localhost:8080/api/rentals/3/pickup"
curl.exe -s -X POST "http://localhost:8080/api/rentals/999/pickup"
```

```text
- GET ?date=2026-12-22 -> HTTP 200: trả về 4 đơn (#1, #3, #6, #7), bao gồm cả đơn kết thúc đúng 2026-12-22 (#3, #6).
- GET ?status=PICKED_UP&category=LENS&date=2026-12-22 -> HTTP 200: trả về 2 đơn (#6, #7).
- GET ?date=2026-13-01 -> HTTP 400: {"error":"date is not a valid calendar date"}
- GET ?category=TRIPOD -> HTTP 400: {"error":"Invalid category filter"}
- POST /api/rentals/1/pickup -> HTTP 200: {"rental":{"id":1,...,"status":"PICKED_UP",...}}
- POST /api/rentals/2/pickup -> HTTP 409: {"error":"Pick-up is only allowed during the rental period"}
- POST /api/rentals/3/pickup -> HTTP 409: {"error":"Only RESERVED rentals can be picked up"}
- POST /api/rentals/999/pickup -> HTTP 404: {"error":"Rental not found"}
```

Ghi các ca: thêm 1–3 ngày, thêm từ 4 ngày, trùng đơn khác của cùng thiết bị, gia hạn lần 3, ngày mới sai, đơn quá hạn, xem lịch sử.

```shell
curl.exe -s -X POST "http://localhost:8080/api/rentals/3/extend" -H "Content-Type: application/json" -d '{"newEndDate":"2026-12-25"}'
curl.exe -s -X POST "http://localhost:8080/api/rentals/1/extend" -H "Content-Type: application/json" -d '{"newEndDate":"2026-12-28"}'
curl.exe -s -X POST "http://localhost:8080/api/rentals/3/extend" -H "Content-Type: application/json" -d '{"newEndDate":"2026-12-26"}'
curl.exe -s -X POST "http://localhost:8080/api/rentals/9/extend" -H "Content-Type: application/json" -d '{"newEndDate":"2026-12-30"}'
curl.exe -s -X POST "http://localhost:8080/api/rentals/4/extend" -H "Content-Type: application/json" -d '{"newEndDate":"2026-02-30"}'
curl.exe -s -X POST "http://localhost:8080/api/rentals/4/extend" -H "Content-Type: application/json" -d '{"newEndDate":"2027-01-10"}'
curl.exe -s -X POST "http://localhost:8080/api/rentals/10/extend" -H "Content-Type: application/json" -d '{"newEndDate":"2026-12-22"}'
curl.exe -s "http://localhost:8080/api/rentals/1"
```

```text
- Gia hạn 3 ngày (đơn #3 -> 2026-12-25) -> HTTP 200: fee=750000, extensionCount=1, extensionFee=750000, history=[{id:1, oldEndDate:"2026-12-22", newEndDate:"2026-12-25", addedDays:3, fee:750000}]
- Gia hạn 5 ngày (đơn #1 -> 2026-12-28) -> HTTP 200: fee=1380000 (3*300000 + 2*240000), extensionCount=1, extensionFee=1380000, history=[{id:2, oldEndDate:"2026-12-23", newEndDate:"2026-12-28", addedDays:5, fee:1380000}]
- Trùng đơn khác bắt đầu đúng ngày trả mới (đơn #3 -> 2026-12-26, trùng đơn #9) -> HTTP 409: {"error":"Device is booked by another rental in the extra days"}
- Gia hạn lần 3 (đơn #9 có extensionCount=2) -> HTTP 409: {"error":"Maximum extension limit (2) reached"}
- Ngày mới sai (đơn #4 -> 2026-02-30) -> HTTP 400: {"error":"newEndDate is not a valid calendar date"}
- Thêm quá 7 ngày (đơn #4 -> 2027-01-10) -> HTTP 400: {"error":"One extension adds at most 7 days"}
- Đơn quá hạn (đơn #10 có endDate=2026-12-19 < 2026-12-21, trước khi trả) -> HTTP 409: {"error":"Rental is overdue; return it instead of extending"} (sau khi trả RETURNED -> HTTP 409: {"error":"Only RESERVED or PICKED_UP rentals can be extended"})
- Xem lịch sử GET /api/rentals/1 (và kiểm tra sau khi reload trang trên http://localhost:5173) -> HTTP 200: trả về rental #1 và history=[{id:2, oldEndDate:"2026-12-23", newEndDate:"2026-12-28", addedDays:5, fee:1380000, createdAt:"2026-12-21"}]
```

Ghi các ca: trả trễ 1–2 ngày, trả trễ từ 3 ngày, phí trễ chạm trần cọc, có phí hư hỏng, phí hư hỏng sai, trả đơn chưa nhận máy, trả sớm (theo quyết định của bạn), báo cáo một khoảng ngày, báo cáo sai tham số.

```shell
curl.exe -s -X POST "http://localhost:8080/api/rentals/10/return" -H "Content-Type: application/json" -d '{}'
curl.exe -s -X POST "http://localhost:8080/api/rentals/11/return" -H "Content-Type: application/json" -d '{}'
curl.exe -s -X POST "http://localhost:8080/api/rentals/6/return" -H "Content-Type: application/json" -d '{"damageFee":600000}'
curl.exe -s -X POST "http://localhost:8080/api/rentals/7/return" -H "Content-Type: application/json" -d '{"damageFee":-5000}'
curl.exe -s -X POST "http://localhost:8080/api/rentals/2/return" -H "Content-Type: application/json" -d '{}'
curl.exe -s -X POST "http://localhost:8080/api/rentals/7/return" -H "Content-Type: application/json" -d '{"damageFee":0}'
curl.exe -s -X POST "http://localhost:8080/api/rentals/10/extend" -H "Content-Type: application/json" -d '{"newEndDate":"2026-12-22"}'
curl.exe -s "http://localhost:8080/api/rentals/report?from=2026-12-01&to=2026-12-21"
curl.exe -s "http://localhost:8080/api/rentals/report?from=2026-12-25&to=2026-12-20"
```

```text
- Trả trễ 2 ngày (đơn #10, endDate=2026-12-19) -> HTTP 200: lateFee=300000, damageFee=0, refundAmount=700000, extraCharge=0, status="RETURNED", returnedDate="2026-12-21"
- Trả trễ 5 ngày chạm trần cọc (đơn #11, endDate=2026-12-16, deposit=1200000) -> HTTP 200: lateFee=1200000, refundAmount=0, extraCharge=0, status="RETURNED"
- Trả có phí hư hỏng vượt cọc (đơn #6, deposit=500000, damageFee=600000) -> HTTP 200: lateFee=0, damageFee=600000, refundAmount=0, extraCharge=100000, status="RETURNED"
- Phí hư hỏng âm (đơn #7, damageFee=-5000) -> HTTP 400: {"error":"damageFee must be >= 0"}
- Trả đơn chưa nhận máy (đơn #2 RESERVED) -> HTTP 409: {"error":"Only PICKED_UP rentals can be returned"}
- Trả sớm (đơn #7, endDate=2026-12-23 > TODAY=2026-12-21, damageFee=0) -> HTTP 200: status="RETURNED", returnedDate="2026-12-21", lateFee=0, refundAmount=400000, rentalFee=600000 (giữ nguyên, không hoàn tiền ngày chưa dùng theo đặc tả)
- Sau khi RETURNED, gia hạn đơn #10 -> HTTP 409: {"error":"Only RESERVED or PICKED_UP rentals can be extended"}
- Báo cáo 2026-12-01 -> 2026-12-21 -> HTTP 200: {"from":"2026-12-01","to":"2026-12-21","returnedCount":9,"lateCount":5,"lateRate":56,"revenue":10290000}
- Báo cáo sai tham số (from > to) -> HTTP 400: {"error":"from cannot be after to"}
```

| STT | Đoạn mã lỗi | Hậu quả khi chạy thật (ví dụ bằng dữ liệu mẫu) | Cách sửa đúng |
|---|---|---|---|
| 1 | `if (rental.getExtensionCount() > MAX_EXTENSION_COUNT)` trong `RentalService.extendRental` | Cho phép gia hạn lần thứ 3 thay vì tối đa 2 lần. Ví dụ với dữ liệu mẫu: đơn `#9` (`extension_count = 2`, `RESERVED`, `2026-12-26` → `2026-12-29`) có `2 > 2` là sai nên vẫn gia hạn được lần 3 lên `2026-12-30` thay vì bị chặn `409`. | Đổi `>` thành `>=`: `if (rental.getExtensionCount() >= MAX_EXTENSION_COUNT)` |
| 2 | `.anyMatch(other -> other.getStartDate().isBefore(newEndDate) && other.getEndDate().isAfter(oldEndDate))` trong `RentalService.extendRental` | Không chặn trùng lịch khi đơn khác bắt đầu đúng ngày `newEndDate` (hoặc kết thúc đúng ngày `oldEndDate + 1`). Ví dụ với dữ liệu mẫu: đơn `#6` (thiết bị 5, `2026-12-20` → `2026-12-22`, `PICKED_UP`) gia hạn đến `2026-12-26` sẽ không bị chặn dù đơn `#20` (thiết bị 5) bắt đầu đúng `2026-12-26`. | Dùng `periodsOverlap(oldEndDate.plusDays(1), newEndDate, other.getStartDate(), other.getEndDate())` để kiểm tra trùng cả hai đầu mút. |
| 3 | `int fee = addedDays <= FULL_PRICE_ADDED_DAYS ? dailyRate * addedDays : (int) Math.round(dailyRate * 0.8 * addedDays);` trong `RentalService.extendRental` | Khi gia hạn từ 4 ngày trở lên, giảm còn 80% cho **tất cả** các ngày thêm thay vì 3 ngày đầu tính 100% và từ ngày thứ 4 mới tính 80%. Ví dụ: đơn `#1` (giá ngày `300.000`, `endDate = 2026-12-23`) gia hạn 5 ngày tới `2026-12-28` bị tính thiếu thành `1.200.000` VND thay vì đúng là `3 * 300.000 + 2 * 240.000 = 1.380.000` VND. | Tách `fullDays = Math.min(addedDays, 3)` (100%) và `discountDays = Math.max(0, addedDays - 3)` (80%): `fullDays * dailyRate + (int) Math.round(discountDays * dailyRate * 0.8)`. |

---

## 6. Git, phạm vi sửa và build (mục 4.5)

Dán kết quả `git log --oneline`, `git diff --stat <commit đầu> HEAD`, `git status` và `npm run build` (trong `frontend/`). Ghi 1–2 câu nhận xét: có tệp nào bị sửa ngoài phạm vi không.

```text
git log --oneline:
ce8f82f Step 4: implement frontend UI for 4.1, 4.2, and 4.3
32de4e5 Step 3: implement 4.3 rental return settlement and report
01134de Step 2: implement 4.2 rental extension and history
db9498d Step 1: implement 4.1 date/category filters, pickup, and diff review
82b6aad Docs: add AGENTS.md, spec.md, and plan.md
e8d6e35 Initial commit: starter-kit

git diff --stat e8d6e35 HEAD:
 AGENTS.md                                          |  26 ++
 docs/plan.md                                       |  33 +++
 docs/spec.md                                       |  65 +++++
 .../com/lenshub/controller/RentalController.java   |  37 ++-
 .../java/com/lenshub/dto/ExtendRentalRequest.java  |   8 +
 .../java/com/lenshub/dto/ReturnRentalRequest.java  |   8 +
 .../main/java/com/lenshub/model/ExtensionLog.java  |  51 ++++
 .../lenshub/repository/ExtensionLogRepository.java |   9 +
 .../java/com/lenshub/service/RentalService.java    | 194 ++++++++++++++-
 lenshub-rental/frontend/src/App.jsx                | 265 ++++++++++++++++++++-
 lenshub-rental/frontend/src/api/rentalsApi.js      |  38 ++-
 submission.md                                      |  15 +-
 12 files changed, 730 insertions(+), 19 deletions(-)

git status:
On branch master
nothing to commit, working tree clean

npm run build (trong lenshub-rental/frontend/):
vite v5.4.21 building for production...
✓ 32 modules transformed.
dist/index.html                   0.42 kB │ gzip:  0.29 kB
dist/assets/index-D5ARogeF.css    0.97 kB │ gzip:  0.47 kB
dist/assets/index-EPky-uqI.js   152.04 kB │ gzip: 48.70 kB
✓ built in 1.05s

Nhận xét: Không có tệp nào bị sửa ngoài phạm vi (sample-agent.diff, database/init.sql, LENSHUB_TODAY được giữ nguyên; .env, backend/build/, backend/.gradle/, frontend/node_modules/ đều được .gitignore loại trừ và không commit lên Git).
```
