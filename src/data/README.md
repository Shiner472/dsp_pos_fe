# Dữ liệu tạm

Dữ liệu lấy từ bản demo Đề xuất 4, dùng khi chưa có API.

| File | Nội dung | Dùng ở |
|---|---|---|
| `categories.ts` | Loại vé, màu nhóm | `services/catalog.ts` |
| `products.ts` | Vé và giá | `services/catalog.ts` |
| `counters.ts` | Quầy, khu vực, vé bán tại từng quầy | `services/catalog.ts` |
| `employees.ts` | Nhân viên, quyền, PIN | `services/auth.ts` |
| `payment.ts` | Tài khoản nhận VietQR | `services/payment.ts` |
| `idleSlides.ts` | Ảnh và chữ quảng cáo lúc chờ | màn khách |
| `occupiedCounters.ts` | Quầy đang có người làm ở máy khác (dữ liệu mẫu) | bảng chọn quầy |
| `parkInfo.ts` | Giờ mở cửa, địa chỉ, hotline | màn khách, cẩm nang, bill |

Chỉ `src/services` được import dữ liệu nghiệp vụ ở đây. Khi có API, thay phần thân hàm trong
`src/services` và xóa file tương ứng; màn hình không phải sửa. `parkInfo.ts` và `idleSlides.ts` là
thông tin tĩnh nên màn hình dùng trực tiếp.

PIN trong `employees.ts` là PIN của bản demo và nằm trong mã JavaScript gửi xuống trình duyệt.
Phải chuyển sang kiểm tra PIN ở server trước khi dùng thật.
