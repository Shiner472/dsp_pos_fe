# CLAUDE.md

Hướng dẫn cho Claude khi làm việc trong dự án này. Trả lời và viết chữ trên giao diện bằng tiếng Việt; tên biến, hàm, file bằng tiếng Anh.

## Dự án

`damsenpark-pos` là frontend web cho phần mềm bán vé tại quầy (POS) của Công viên Văn hóa Đầm Sen.

- Màn hình nhân viên: cảm ứng, **1024×768**.
- Màn hình khách: **1024×768**, chỉ hiển thị, khách không thao tác.
- Quầy dùng PC có cùng giao diện và cùng thao tác với máy POS.
- Phải bán được vé khi mất mạng.

**Nguồn thiết kế: Đề xuất 4 "Thẻ vé phẳng"** (không dùng Đề xuất 5):
https://ui-editor.williamthanhtrung.id.vn/r/dam-sen/docs/design/suggested/DSP_POS_Demo_customer.html?data=local#v4

- Mở với `?data=local` khi bấm thử. `?data=shared` ghi vào dữ liệu demo chung của mọi người.
- Khi chữ mô tả trên trang demo khác với giao diện chạy thật, làm theo giao diện chạy thật.
- Demo vẽ ở 1366×768 (nhân viên) và 1280×800 (khách). Sản phẩm chạy ở **1024×768** cho cả hai, nên lấy màu, thành phần và thao tác từ demo, còn kích thước bố cục theo file này. Không thu nhỏ cả trang bằng `zoom` hay `transform: scale`.
- Nền xám viền nét đứt, nhãn "DEMO", thanh kịch bản, khung máy và nút chuyển màn hình là đồ của bản demo. **Không** đưa vào sản phẩm.
- Demo là một file HTML đã đóng gói. Chỉ tham khảo giao diện và hành vi, không chép mã.

## Lệnh

```bash
npm install
npm run dev      # chạy local
npm run build    # tsc -b && vite build
npm run lint     # eslint
```

Chưa có test. Trước khi báo xong việc, chạy `npm run build` và `npm run lint`.

## Hiện trạng mã nguồn

Đã có đủ màn hình cho luồng bán vé: đăng nhập, mở ca, bán vé, thanh toán, giao dịch ca, báo cáo, chốt ca, cài đặt (`/sell`, `/orders`, `/reports`, `/close`, `/settings`) và màn khách (`/customer`). Chưa có API: dữ liệu danh mục nằm trong `src/data`, giao dịch lưu trong `localStorage` của máy.

Những chỗ đang chờ API hoặc cấu hình, đều gom ở `src/services`:

| Việc | Hiện tại | Khi có API |
|---|---|---|
| Vé, giá, quầy | đọc `src/data` | sửa `services/catalog.ts` |
| PIN, quyền | PIN demo trong `src/data/employees.ts` | kiểm tra ở server, sửa `services/auth.ts` |
| Mã VietQR | chưa có tài khoản nên không hiện mã | điền `src/data/payment.ts` |
| Ngân hàng báo có | nhân viên xác nhận, khoản đó "chờ đối soát" | gán `watchTransfer` trong `services/payment.ts` |
| Thẻ / Ví | nhân viên nhập mã chuẩn chi trên biên lai | nối máy cà thẻ |
| Kiểm tra mạng | gọi trang 204 của Google | đổi `PROBE_URL` trong `services/network.ts` sang POS server |
| Đồng bộ đơn, ca | xếp hàng trên máy, chưa gửi | gán `transport` trong `services/sync.ts` |
| QR trên vé, vé đã quét | in số vé, chưa ký `DS1:` | sửa `services/tickets.ts` |

| Việc | Thư viện đã cài |
|---|---|
| UI | React 19, TypeScript 6, Vite 8, Tailwind 4 |
| Điều hướng | `react-router` 7 |
| Dữ liệu từ server | `@tanstack/react-query` + `axios` |
| Trạng thái cục bộ (giỏ, ca, thanh toán) | `zustand` |
| Form | `react-hook-form` + `zod` + `@hookform/resolvers` |
| QR | `qrcode.react` |
| In | `react-to-print` |

Dùng các thư viện này trước khi đề nghị thêm thư viện mới.

### Cấu trúc

```
src/
  app/           router, khung màn nhân viên, header, việc chạy nền
  features/      auth, shift, sell, payment, orders, reports, settings, printing, customer-display
  components/    thành phần dùng chung: PinPad, PinDialog, Dialog, MoneyInput, VirtualKeyboard...
  hooks/
  services/      ranh giới với bên ngoài: API, ngân hàng, đồng bộ, màn khách
  stores/        zustand, lưu localStorage (khóa `dsp.*`)
  lib/           hàm thuần: tiền, thanh toán, ca, hoàn vé, báo cáo, VietQR, Telex
  data/          dữ liệu tạm lấy từ demo, xem `src/data/README.md`
  types/
```

- Component không import `src/data` (trừ `parkInfo.ts`), chỉ gọi qua `src/services`.
- Đơn chỉ được ghi trong `stores/orders.ts` (`recordSale`, `recordRefund`). `recordSale` chống ghi trùng theo `paymentId`.
- Thao tác cần duyệt dùng `PinDialog`, sau đó gọi `audit()`.
- Muốn in thì gọi `enqueuePrint()`; `PrintHost` in lần lượt từng việc.
- Ô nhập dùng `MoneyInput` / `TextInput` để có bàn phím ảo.
- Icon tròn ở góc dưới bên trái khi chạy `npm run dev` là Vite DevTools, không có trong bản build.

### Quy ước TypeScript

- `verbatimModuleSyntax`: dùng `import type` cho kiểu.
- `erasableSyntaxOnly`: không dùng `enum`, `namespace`, parameter property. Dùng union chuỗi hoặc object `as const`.
- `noUnusedLocals` và `noUnusedParameters` đang bật, biến thừa làm hỏng build.

## Giao diện

### Màu

| Vai trò | Mã |
|---|---|
| Xanh chính: header, mục đang chọn | `#0B6E3B` |
| Xanh đậm: nút hành động chính | `#053A1F` |
| Xanh nhạt: nền phụ | `#E8F5EE` |
| Nền vùng làm việc | `#F4FAF6` |
| Viền nhạt | `#D1FAE5` |
| Chữ chính / chữ phụ | `#0F172A` / `#64748B` |
| Cảnh báo | `#F59E0B` |
| PIN sai | `#E91E63` |
| Hủy, xóa | `#E11D48` |
| Focus, đang chọn để sắp xếp | `#F5B400` |

Màu nhóm vé (dải trái của thẻ và chấm ở cột Loại vé):

| Nhóm | Mã | Nhóm | Mã |
|---|---|---|---|
| Vé cổng | `#C026D3` | Vé thể dục | `#EA580C` |
| Vé trọn gói | `#0891B2` | Trò chơi cảm giác mạnh | `#EF4444` |
| Vé Combo | `#CA8A04` | Tương tác ảo | `#1D4ED8` |
| Phụ thu | `#6B7228` | Trò chơi thiếu nhi | `#EC4899` |
| Vé Combo Liên thông | `#16A34A` | Giải trí (gồm vé Băng Đăng) | `#0F766E` |
| Vé xe điện | `#7C3AED` | Dịch vụ, trải nghiệm & phụ thu | `#65A30D` |
| Vé Happy Kids | `#DB2777` | | |
| Vé Thủy Cung | `#0E7490` | | |

Khai báo màu thành token trong `@theme` của Tailwind, không viết mã màu rải rác.

### Chữ, tiền, vùng chạm

- Một font duy nhất: **Roboto**, đóng gói trong app, không tải từ CDN vì máy chạy offline. Mã đơn cũng dùng Roboto, không dùng `font-mono`.
- Tiền là số nguyên VNĐ, dấu chấm ngăn nghìn. Trên thẻ vé không kèm "đ" (`160.000`), các nơi khác có "đ" (`160.000đ`). Cột số dùng `tabular-nums`.
- Mục tiêu vùng chạm: tối thiểu 44px, phím số khoảng 56–64px. Không có chức năng nào chỉ dùng được bằng hover.
- Icon không kèm chữ phải có `aria-label`.

### Màn Bán vé (1024×768)

Header xanh cao 64px, bên dưới là ba vùng:

1. **Cột Loại vé**, mặc định thu gọn 68px (chấm màu và số loại vé), mở rộng 180px. Khi mở rộng, mỗi dòng có thêm tên. Dòng đầu là "Tất cả". Cuối cột có "Sắp xếp vị trí".
2. **Lưới thẻ vé**, chiếm phần còn lại: ở 1024px là **3 vé mỗi hàng** khi cột Loại vé mở rộng, **4 vé mỗi hàng** khi thu gọn. Màn rộng hơn thì thẻ giữ cỡ (rộng tối thiểu 104px) và tự thêm vé mỗi hàng, không kéo dài thẻ. Khoảng cách 8px, thẻ cao đều 112px.
3. **Đơn hàng**, rộng cố định 480px bên phải: danh sách vé ở trên, tổng tiền và thanh toán ghim ở dưới.

Thanh toán là bảng 7 cột như demo, mỗi lần trả một hàng: #, Số tiền, Hình thức, Khách đưa, Thối, Xác nhận, X (độ rộng cột ở `payment-columns` trong `index.css`). Nút xác nhận đổi theo hình thức: Thu tiền, Tạo QR (offline: Hiện QR), Cà thẻ; đang chờ là Sửa, thu xong là ✓ và giờ. Phần chờ QR hoặc mã chuẩn chi mở ngay dưới hàng đó. Nút X rộng 26px là ngoại lệ của mức chạm 44px, vì vuốt trái cũng xóa được.

Không có cuộn ngang ở bất kỳ màn nào.

**Thẻ vé**
- Góc vuông, phủ kín màu nhạt cùng tông nhóm, chữ đen; không dải màu bên trái, không gradient, không họa tiết.
- Tên 16px đậm, hiện đủ, không cắt "…". Tên dài thì giảm cỡ chữ, thấp nhất 12px.
- Giá 20px đậm, góc dưới phải.
- Đã chọn: nền đậm hơn, viền 3px màu nhóm và nhãn `×n` ở góc trên phải.
- Chạm thẻ là thêm 1 vé.

**Dòng vé trong đơn**: nút −/+, nút xóa, vuốt trái cũng xóa. Chạm vào đơn giá để sửa giá (nhập giá mới, lý do, PIN người duyệt).

**Header**, từ trái sang: logo, tên quầy và nhân viên, menu; Cẩm nang ca trực, đồng bộ, màn hình khách, hàng chờ in, máy in, Online/Offline, cài đặt, đăng xuất. Nhóm bên phải chỉ hiện icon để đủ chỗ cho 4 mục menu của Trưởng ca; Online/Offline phân biệt bằng cả icon và màu. Sau nút cài đặt có nút **toàn màn hình / thoát** (`components/FullscreenButton.tsx`) cho máy không có bàn phím; màn đăng nhập và mở ca cũng có ở góc phải. Trình duyệt chỉ cho phóng to sau khi chạm, tải lại trang thì chạm lại.

**Sắp xếp vị trí**: kéo cả thẻ thả lên thẻ khác (hoặc chạm lần lượt hai thẻ) để đổi chỗ; cảm ứng giữ 0,3 giây rồi kéo. Kéo dọc cả dòng để đổi thứ tự loại vé. Không hiện khung hướng dẫn. Cuối cột có "Đặt lại mặc định" và "Hoàn tất". Lưu theo quầy.

**Bàn phím ảo** trượt lên từ đáy khi chạm ô nhập: loại số có phím `000`, loại chữ hỗ trợ Telex. Bật/tắt trong Cài đặt nhanh. Ô đang nhập không được bị bàn phím che. Riêng ô Số tiền và Khách đưa lúc thanh toán dùng bàn phím số trải ngang đáy màn (thanh ô nhập có Xóa số, Xong, thu xuống); các ô khác trong vùng đơn hàng vẫn để bàn phím bên trái.

## Luồng nghiệp vụ

```
Chọn quầy mặc định (lần đầu) → Đăng nhập PIN → Mở ca → Bán vé ⇄ Thanh toán → Chốt ca → Đăng xuất
```

### Đăng nhập và khóa máy
- PIN 4 số, tự gửi khi đủ 4 số. PIN xác định nhân viên, không có ô tên đăng nhập.
- Sai 5 lần: khóa đăng nhập trên máy 15 phút, hoặc người có quyền duyệt mở khóa sớm.
- 5 phút không thao tác: khóa màn hình, giữ nguyên giỏ. Chỉ nhân viên của ca đang mở mở được.

### Ca bán
- Mỗi quầy chỉ có một ca mở. Chưa mở ca thì chưa bán được.
- Mở ca chỉ nhập một số tiền đầu ca, không đếm mệnh giá.
- Quầy đang có ca của người khác: người đó đăng nhập bán tiếp, hoặc người có quyền chốt ca hộ.
- Chốt ca đếm tiền theo mệnh giá. `Tiền mặt dự kiến = đầu ca + thu tiền mặt − hoàn tiền mặt`. Lệch khác 0 thì cần lý do từ 5 ký tự và PIN người duyệt.
- Doanh thu ca = Tiền mặt + VietQR + Thẻ / Ví (đã trừ hoàn tiền, không tính tiền đầu ca). VietQR **chờ đối soát vẫn được cộng**, ghi rõ số chờ dưới ô VietQR và trên biên bản bàn giao.
- Còn đơn chờ thanh toán thì không chốt được, lý do hiện bằng chữ nhỏ dưới nút chốt ca (màn này không có dòng thông báo chốt hộ, đối soát, đồng bộ). Còn đơn chờ đồng bộ thì vẫn chốt được.
- Chỉ đổi quầy của máy khi không có ca mở, cần quyền Cài đặt máy POS. Đổi ở ô Quầy hiện tại của màn Đăng nhập (chọn quầy rồi nhập PIN) hoặc nút Đổi quầy ở màn Mở ca.

### Thanh toán
- Làm ngay trong vùng đơn hàng, **không mở hộp thoại**. Bấm THANH TOÁN tạo dòng 1: tiền mặt, đủ tổng tiền.
- Tối đa **5 dòng** mỗi bill, mỗi dòng một hình thức: Tiền mặt, VietQR, Thẻ / Ví. Tổng các dòng không vượt tổng bill.
- Trạng thái dòng: `EDIT → WAIT → OK`. Tiền mặt chuyển thẳng sang `OK`. Dòng `WAIT` có thể quay lại sửa.
- Tiền mặt có "Khách đưa" và "Thối"; đưa thiếu thì không xác nhận được.
- VietQR hiện mã trên cả hai màn hình, hoàn tất khi ngân hàng báo nhận tiền.
- **Chưa in bill thì thu ngân làm gì cũng được**: giỏ luôn mở (đang chờ QR, thẻ mà đổi vé thì hủy lượt chờ), xóa được cả dòng đã thu, Hủy đơn được cả khi đã thu tiền. Đã thu tạm thì giỏ hiện "Đã thu tạm".
- Bỏ tiền đã thu (xóa dòng `OK`, hủy đơn) phải bấm "Đã trả khách" (`RefundConfirm`), có ghi nhật ký. VietQR, thẻ hoàn lại đúng đường đã thu.
- **Đợt thu**: mỗi lần tiền thu vừa đủ tổng đơn thì các lần trả mới gộp thành một đợt, nhớ số vé đợt đó trả cho (`sealBatch`). Xóa một khoản thuộc đợt thì hỏi rồi bỏ cả đợt: mọi khoản của đợt và đúng các vé đó; có nút "Chỉ xóa khoản thu" để đổi cách trả mà giữ vé. Khoản đặt cọc chưa đủ đợt thì chỉ xóa tiền. Bớt vé trong giỏ thì đợt bớt theo; đổi ngang giá thì vé mới thuộc đợt đang dư tiền.
- Sau khi thu, vùng tổng tiền hiện: Tổng tiền mới, Đã thu trước đó (tách theo hình thức), Cần thu thêm hoặc Cần trả lại khách.
- Đơn mới thấp hơn số đã thu: phần dư nằm trong tiền mặt thì bấm "Đã trả lại khách" (`refundCash`); dư hơn số tiền mặt thì phải xóa dòng VietQR, thẻ rồi thu lại. Báo cáo ca theo số thực thu.
- Chỉ ghi đơn khi đã thu đủ và bấm "Hoàn tất & In vé", **đúng một lần** (`recordSale` chống trùng), rồi in và mở đơn mới. Trước đó vẫn sửa vé được. Tiền thu tạm chưa vào báo cáo, còn đơn dở thì không chốt ca được.
- Giá tự đổi khi giỏ đang mở: tính lại giỏ và báo "Giá đã thay đổi". Đơn đang chờ thanh toán giữ giá cũ.

### Màn hình khách
Bố cục 1024×768 như demo, dưới cùng là dải bản quyền 30px. Khung thiết kế 1024×768 được phóng cho vừa cửa sổ, màn rộng hoặc cao hơn thì khung nới theo để luôn phủ kín, không chừa viền (`useFitScale`). Cập nhật tức thì theo màn nhân viên (`features/customer-display`):
- **Chờ** (`IdleScreen`): quảng cáo toàn màn hình đổi ảnh mỗi 6 giây (`src/data/idleSlides.ts`), giờ mở cửa, hotline; góc phải là giờ hoạt động, tên quầy, Offline.
- **Đang chọn vé** (`OrderScreen`): lời chào Senno & Senny bên trái; bảng vé có giá gốc, được giảm, thành tiền và tổng bên phải.
- **Thanh toán** (`PaymentScreen`): đơn hàng và tổng bên trái; bên phải là từng lần trả kèm trạng thái, đã thanh toán, còn lại, khung QR hoặc lời mời cà thẻ. Chưa điền tài khoản nhận tiền (`src/data/payment.ts`) thì màn khách vẽ **mã minh họa** có ghi rõ, quét chỉ ra dòng chữ; điền xong thì tự dùng mã VietQR thật.
- **Thông báo nhỏ** (`toast(text, tone, detail?)`) là thẻ trắng góc phải dưới header, viền xanh 2px như thẻ VietQR, thêm vạch trái đậm và icon xanh (lỗi: đỏ, có nút đóng), cho chạm xuyên qua. Cùng một cột với thẻ thanh toán VietQR.
- **Thu VietQR xong** (nhân viên bấm xác nhận, sau này là ngân hàng báo có): máy nhân viên hiện thẻ "Thanh toán thành công · VietQR" góc phải 6 giây (`showPaidNotice`). Chỉ ghi "Ngân hàng báo tiền đã vào tài khoản" khi thật sự do ngân hàng báo; tự xác nhận thì ghi "chờ đối soát".
- **Trả đủ**: vẫn màn thanh toán, thêm dải xanh cảm ơn, rồi về màn chờ.

**Toàn màn hình không cần bàn phím** (`services/display.ts`): nút "Mở màn hình khách" đặt cửa sổ sang màn thứ hai (Window Management API, Chrome/Edge, hỏi quyền một lần) và chuyển quyền bấm để màn khách tự phóng to. Không được thì chạm/bấm vào màn khách để phóng to; giữ 3 giây để thoát. Chỉ có một màn thì không tự phóng to. Đóng bằng nút "Đóng màn khách" trong menu màn hình. Windows phải để hai màn ở chế độ Extend.

Không hiện thông tin nội bộ trên màn này (PIN, doanh thu, lỗi máy in).

### Offline và đồng bộ
- Trạng thái mạng lấy từ `services/network.ts`: thử ra internet mỗi 10 giây (`PROBE_URL`), không chỉ dựa vào `navigator.onLine`. Nơi khác đọc `online` trong `stores/ui.ts`. Nút Online/Offline chỉ hiện trạng thái, không bấm để giả lập như demo.
- Mất mạng vẫn bán bình thường, có banner báo. Màn khách hiện "Đang hoạt động Offline". Đơn lưu trên máy, tự gửi khi có mạng.
- Offline: VietQR đổi thành **QR tĩnh** của quầy (khách tự nhập số tiền, nhân viên xem biên lai, bill ghi "chờ đối soát"). Thẻ / Ví bị khóa.
- Gửi hàng đợi đúng thứ tự. Server trả `pending` thì dừng ở bản ghi đó, không bỏ qua.
- Danh mục vé, giá, quyền lấy từ POS server và được lưu sẵn trên máy.

### In vé

- Bản `.exe` (vỏ Electron, có `window.posPrinter`, xem `services/printer.ts`): chọn máy in ở menu máy in hoặc Cài đặt, hỏi Windows trạng thái kết nối định kỳ, in thử, và in thẳng không hiện hộp thoại. Máy in mất kết nối thì việc in báo Lỗi để Thử lại. Bản web hoặc chưa chọn máy in thì in qua hộp thoại của trình duyệt. Hết giấy tùy driver có báo hay không, nên vẫn giữ nút báo hỏng.- Mỗi vé một mã QR; một đơn in một bill và từng vé. Khổ 80mm hoặc 58mm.
- In nền qua hàng chờ, bill mới được ưu tiên. In lỗi thì có "Thử lại".
- Máy in chưa sẵn sàng: cảnh báo trước khi thanh toán. Nếu vẫn bán thì vé vào hàng chờ **In bù**, và không được ghi là "Đang in".
- Số vé: `P` + máy (3 số) + `yyMMdd` + số thứ tự trong ngày (5 số) + số kiểm tra `(máy × stt) % 10`.
- QR vé bắt đầu bằng `DS1:` và được ký Ed25519. Demo tự sinh khóa trong trình duyệt; sản phẩm thật dùng khóa do POS server cấp.

### Báo cáo
- Cột trái: Bảng kê bán vé (quầy trò chơi: Bảng kê bán vé lẻ) và Báo cáo hoàn vé. Bố cục theo demo đề xuất 4: đầu trang công viên, thời gian in và người in, khung TÌM KIẾM, bảng kẻ ô.
- Bảng kê: STT, Tên thẻ, Đơn giá, Vé hoàn, Thực bán, Thành tiền, có dòng Bằng chữ; bản in có ngày và ô ký (Giám đốc, Kế toán, Phụ trách bộ phận, Người lập) ngay dưới bảng. Hoàn vé: 13 cột từ Ngày Hóa Đơn đến Điểm Bán Vé, có ô ký Giám đốc, Kế toán, Phụ trách bộ phận, Người lập.
- Khung tìm kiếm Bảng kê theo phần mềm khách đang dùng, hai hàng. Hàng trên: Loại vé, Quầy vé, Tài khoản, Từ giờ, Tới giờ, ngày, nút Tìm kiếm (tra trong một ngày) và Xuất Excel. Hàng dưới: Từ giờ, Tới giờ, Từ ngày, Tới ngày, nút Xem theo chu kỳ (tra nhiều ngày).
- Ô ngày giờ trong Báo cáo luôn hiện `dd/mm/yyyy` và 24 giờ, không theo ngôn ngữ máy.
- "Xem bản in" mở bản xem trước (A4, báo cáo hoàn vé A4 ngang), "In báo cáo" in đúng bản đó. "Xuất Excel" cùng cột với bảng.

### Chọn quầy
- Không khóa và không đánh dấu quầy đang có người làm (khi chọn quầy mặc định và đổi quầy). Lưu ý: số thứ tự mã đơn đếm riêng trên từng máy, hai máy cùng một quầy có thể sinh mã đơn trùng nhau; có API thì để máy chủ cấp số.
- Màu khu Đầm Sen Nước là xanh ngọc (`--color-zone-dsn`) để không trùng màu xám của quầy bận.

### Viền focus
- Nút đang được focus **không** có viền (bỏ viền vàng theo yêu cầu). Viền vàng chỉ còn để đánh dấu thẻ vé, loại vé đang kéo và quầy đang chọn.

### Khu dữ liệu
- Giao dịch ca và Báo cáo chỉ hiện dữ liệu cùng khu với quầy đang chọn, chia ba khu: **cổng** (gộp LLQ, TT, 1A), **Đầm Sen Nước**, **Quầy trò chơi** (gồm Khu thiếu nhi). Ô chọn Quầy vé, Điểm bán vé và tìm mã đơn/mã vé cũng giới hạn trong khu (`listAreaCounters`).

### Giao dịch ca
- Bố cục theo ảnh mẫu người dùng duyệt: tiêu đề "Giao dịch trong ca", ô quét mã vé, "Mở bill", "Nhật ký thao tác (n)", bảng Mã đơn (kèm nhãn Bán/Hoàn/Đổi), Giờ, Khách, Số vé, Thanh toán (tiền mặt ghi Đưa và Thối), Tổng, Trạng thái đồng bộ.
- Bấm một đơn thì chi tiết hiện ngay trong màn (không phải hộp thoại): nút quay lại, mã đơn và nhãn, nút Hoàn vé, Đổi vé, In lại vé; bảng Tên vé, SL, Đơn giá, Giảm, Thành tiền với Tạm tính và Tổng thanh toán; cột phải Khách hàng, Thanh toán (không có khối Hóa đơn VAT).
- Hiện **mọi đơn của khu lưu trên máy**, của mọi người và mọi ca, mới nhất trên cùng. Không thêm nút lọc, cột hay nhãn ngoài ảnh mẫu.

### Hoàn, đổi, in lại
- Bill gốc không bị sửa. Hoàn tạo bill hoàn `<mã gốc>/<số>`, tiền trả theo hình thức đã thu.
- Đổi vé: chọn vé trả lại, trưởng ca duyệt, bán vé mới. Bill hoàn và bill bổ sung chỉ được ghi khi đơn mới hoàn tất; hủy giữa chừng thì không vé nào bị hoàn.
- Vé đã quét ở cổng hoặc đã hoàn thì không hoàn, không đổi, không in lại.
- In lại miễn phí 1 lần mỗi vé, từ lần sau cần duyệt. Vé ghi "In lại lần n".

### Quyền
- Thu ngân thấy Bán vé, Chốt ca. **Trưởng ca** thấy thêm Giao dịch ca, Báo cáo. Vai trò này gọi là Trưởng ca (mã TC…), không dùng "quản lý".
- **Trưởng ca vào can thiệp**: nút "Trưởng ca" trên header của thu ngân, nhập PIN có quyền `pos.approve` thì mở Giao dịch ca, Báo cáo ngay trên ca đang mở (`supervisor` trong `stores/session.ts`). Ca, tiền vẫn của thu ngân; hoàn, đổi vé vẫn duyệt PIN như cũ. Dải vàng có nút Thoát; khóa màn hình, đăng xuất cũng thoát. Nhật ký ghi lúc vào, ra và gắn tên trưởng ca vào các việc trong lúc đó.
- Quyền có tên: `pos.approve`, `pos.shift.close`, `pos.shift.close.self`, `pos.data_transfer`, `pos.terminal.setup`.
- Cần PIN người duyệt: hoàn, đổi, in lại từ lần 2, sửa giá, mở két ngoài bán hàng, chênh lệch két.
- Các thao tác trên đều ghi nhật ký: ai làm, ai duyệt, lý do, thời điểm. Nhật ký chỉ xem, không sửa hay xóa.
- Mỗi quầy chỉ hiện loại vé được Admin cấu hình cho quầy đó.

## Nguyên tắc khi viết mã

- Tách phép tính tiền, chia dòng thanh toán, tính thối và chốt ca thành hàm thuần, không đặt trong component.
- Không ghi cứng danh sách vé, giá, quầy, nhân viên hay PIN trong component. Khi chưa có API, để dữ liệu mẫu trong `src/data`.
- Không lưu PIN hay khóa ký vào `localStorage`, không ghi chúng ra log.
- Không để hỏng bán hàng vì lỗi mạng, máy in hay màn hình khách. Báo lỗi kèm cách xử lý.
- Kiểm tra cả hai màn ở 1024×768, cả khi Offline và khi bàn phím ảo đang mở.

## Chưa chốt

Hỏi lại trước khi tự quyết:
- API của POS server: địa chỉ, xác thực, định dạng dữ liệu.
- Cách lưu đơn offline lâu dài (hiện tạm dùng `localStorage`) và cách điều khiển máy in, két tiền (bản web in qua trình duyệt, bản .exe in qua driver Windows, két mở bằng chìa).
- Màn khách trên máy khác (hiện hai cửa sổ cùng trình duyệt, nối bằng `BroadcastChannel`).
- Giảm giá trên tổng đơn và hủy đơn đã bán: mã demo có hộp thoại nhưng giao diện Đề xuất 4 không có nút mở.
- Phạm vi giai đoạn đầu. Demo còn có App Giám đốc, thẻ thành viên, vòng tay và hóa đơn VAT.
