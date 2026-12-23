# Đầm Sen POS

Phần mềm bán vé tại quầy của Công viên Văn hóa Đầm Sen. React 19, TypeScript, Vite, Tailwind 4.

```bash
npm install
npm run dev      # chạy local
npm run build    # kiểm tra kiểu và đóng gói vào dist/
npm run lint
```

- Màn nhân viên: `http://localhost:5173/`, thiết kế cho 1024×768.
- Màn khách: `http://localhost:5173/customer`, hoặc bấm icon màn hình trên header rồi kéo cửa sổ sang màn hình thứ hai. Hai màn phải mở trong cùng một trình duyệt.
- PIN dùng thử nằm trong `src/data/employees.ts`.

## Dữ liệu tạm

Chưa có API nên vé, giá, quầy và nhân viên nằm trong `src/data`. Khi có API chỉ sửa `src/services`, xem [src/data/README.md](src/data/README.md).

Đơn, ca và nhật ký lưu trong `localStorage` của trình duyệt. Xóa dữ liệu trình duyệt là mất các đơn chưa gửi.

## In vé

App in qua máy in mặc định của Windows. Để không hiện hộp thoại in, mở Chrome với tham số `--kiosk-printing`. Khổ giấy 80mm hoặc 58mm chọn trong Cài đặt nâng cao, mục Thiết bị.

Xem [CLAUDE.md](CLAUDE.md) để biết quy tắc giao diện, nghiệp vụ và những phần đang chờ API.
