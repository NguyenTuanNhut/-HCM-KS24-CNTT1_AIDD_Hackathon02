# PHIẾU NỘP BÀI – HACKATHON 01

- **Mã đề:** 02
- **Họ và tên:**Nguyễn Tuấn Nhựt
- **Lớp:** CNTT2
- **Link repository GitHub:**
- **Hệ điều hành:** (Windows / macOS)
- **Phiên bản Java, Node.js:**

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
(Lệnh hoặc thao tác đã chạy)
```

```text
(Kết quả)
```

---

## 3. Bằng chứng chạy thật – mục 4.2 (Gia hạn và lịch sử)

Ghi các ca: thêm 1–3 ngày, thêm từ 4 ngày, trùng đơn khác của cùng thiết bị, gia hạn lần 3, ngày mới sai, đơn quá hạn, xem lịch sử.

```shell
(Lệnh hoặc thao tác đã chạy)
```

```text
(Kết quả)
```

---

## 4. Bằng chứng chạy thật – mục 4.3 (Trả máy và báo cáo)

Ghi các ca: trả trễ 1–2 ngày, trả trễ từ 3 ngày, phí trễ chạm trần cọc, có phí hư hỏng, phí hư hỏng sai, trả đơn chưa nhận máy, trả sớm (theo quyết định của bạn), báo cáo một khoảng ngày, báo cáo sai tham số.

```shell
(Lệnh hoặc thao tác đã chạy)
```

```text
(Kết quả)
```

---

## 5. Phản biện mã agent – mục 4.4 (`sample-agent.diff`)

| STT | Đoạn mã lỗi | Hậu quả khi chạy thật (ví dụ bằng dữ liệu mẫu) | Cách sửa đúng |
|---|---|---|---|
| 1 | `if (rental.getExtensionCount() > MAX_EXTENSION_COUNT)` trong `RentalService.extendRental` | Cho phép gia hạn lần thứ 3 thay vì tối đa 2 lần. Ví dụ với dữ liệu mẫu: đơn `#9` (`extension_count = 2`, `RESERVED`, `2026-12-26` → `2026-12-29`) có `2 > 2` là sai nên vẫn gia hạn được lần 3 lên `2026-12-30` thay vì bị chặn `409`. | Đổi `>` thành `>=`: `if (rental.getExtensionCount() >= MAX_EXTENSION_COUNT)` |
| 2 | `.anyMatch(other -> other.getStartDate().isBefore(newEndDate) && other.getEndDate().isAfter(oldEndDate))` trong `RentalService.extendRental` | Không chặn trùng lịch khi đơn khác bắt đầu đúng ngày `newEndDate` (hoặc kết thúc đúng ngày `oldEndDate + 1`). Ví dụ với dữ liệu mẫu: đơn `#6` (thiết bị 5, `2026-12-20` → `2026-12-22`, `PICKED_UP`) gia hạn đến `2026-12-26` sẽ không bị chặn dù đơn `#20` (thiết bị 5) bắt đầu đúng `2026-12-26`. | Dùng `periodsOverlap(oldEndDate.plusDays(1), newEndDate, other.getStartDate(), other.getEndDate())` để kiểm tra trùng cả hai đầu mút. |
| 3 | `int fee = addedDays <= FULL_PRICE_ADDED_DAYS ? dailyRate * addedDays : (int) Math.round(dailyRate * 0.8 * addedDays);` trong `RentalService.extendRental` | Khi gia hạn từ 4 ngày trở lên, giảm còn 80% cho **tất cả** các ngày thêm thay vì 3 ngày đầu tính 100% và từ ngày thứ 4 mới tính 80%. Ví dụ: đơn `#1` (giá ngày `300.000`, `endDate = 2026-12-23`) gia hạn 5 ngày tới `2026-12-28` bị tính thiếu thành `1.200.000` VND thay vì đúng là `3 * 300.000 + 2 * 240.000 = 1.380.000` VND. | Tách `fullDays = Math.min(addedDays, 3)` (100%) và `discountDays = Math.max(0, addedDays - 3)` (80%): `fullDays * dailyRate + (int) Math.round(discountDays * dailyRate * 0.8)`. |

---

## 6. Git, phạm vi sửa và build (mục 4.5)

Dán kết quả `git log --oneline`, `git diff --stat <commit đầu> HEAD`, `git status` và `npm run build` (trong `frontend/`). Ghi 1–2 câu nhận xét: có tệp nào bị sửa ngoài phạm vi không.

```text
(Dán kết quả tại đây)
```
