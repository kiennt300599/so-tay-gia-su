# Sổ Tay Gia Sư

Ứng dụng web tĩnh (HTML5 / CSS3 / Vanilla JS, không cần bước build) giúp gia sư quản lý học sinh, lịch dạy, tính học phí và tạo phiếu báo cáo học phí kèm mã QR chuyển khoản VietQR gửi phụ huynh. Toàn bộ dữ liệu được lưu cục bộ bằng file `.json` ngay trên máy tính, không cần máy chủ hay cài đặt phức tạp.

---

## Tính năng chính

### 1. Tổng quan (`Tổng quan`)
- Thống kê nhanh các chỉ số trong tháng hiện tại.
- Hiển thị lịch dạy **Hôm nay & Ngày mai**.
- Danh sách học sinh còn nợ học phí.
- Biểu đồ cột thu nhập **6 tháng gần nhất** (Dự kiến và Đã nhận).

### 2. Quản lý lịch dạy (`Lịch dạy`)
- Xem lịch theo **Tuần** hoặc theo **Tháng**, lọc theo từng học sinh.
- Hỗ trợ 5 trạng thái buổi học: `Đã lên lịch`, `Đã dạy`, `Dạy bù`, `Học sinh nghỉ (có báo trước)`, `Hủy buổi`.
- Hỗ trợ **dạy nhóm** (chọn nhiều học sinh trong một buổi), **lặp lại hằng tuần** theo các thứ trong tuần, và **cảnh báo trùng lịch** theo thời gian thực.
- Hỗ trợ **Copy lịch theo ngày**: chọn ngày nguồn và các buổi cần nhân bản sang một hoặc nhiều ngày đích (+1 ngày, +7 ngày, +14 ngày, 4 tuần tiếp theo), tự động bỏ qua buổi trùng sẵn, cảnh báo trùng giờ, và hỗ trợ sao chép lịch trong ngày dạng văn bản gửi Zalo.

### 3. Quản lý học sinh (`Học sinh`)
- Thêm, sửa, tìm kiếm và lọc theo trạng thái (`Đang học`, `Tạm nghỉ`).
- Hỗ trợ 3 hình thức tính học phí:
  - **Theo buổi dạy**
  - **Theo giờ dạy**
  - **Gói cố định theo tháng**

### 4. Tính tiền & Thanh toán (`Tính tiền & Thanh toán`)
- Tự động tổng hợp số buổi, số giờ và tiền học dựa trên các buổi `Đã dạy` và `Dạy bù`.
- Hỗ trợ thêm các khoản **điều chỉnh học phí** (`+ Cộng / Thưởng`, `- Giảm giá`, `- Trừ tiền`) áp dụng một tháng hoặc lặp lại từ tháng được chọn.
- Theo dõi số tiền đã nhận, còn nợ và in/xuất **bảng kê tháng**.

### 5. Báo cáo học phí & Xuất ảnh PNG (`Báo cáo học phí (PNG)`)
- Xem trước phiếu báo cáo trực quan theo thời gian thực gồm: thông tin học sinh, ngày học, nhận xét học tập, lộ trình sắp tới, lịch học cố định, tổng học phí và mã QR thanh toán.
- Hỗ trợ sao chép nhận xét và lộ trình từ tháng trước.
- **Tạo mã VietQR (Napas 247)** tự động gắn số tiền cần đóng và nội dung chuyển khoản:
  - Tự tạo chuỗi EMVCo VietQR cục bộ bằng thư viện `qrcode` (hoạt động ngay cả khi mất mạng hoặc tránh lỗi CORS khi xuất ảnh) và kết hợp tải mẫu ảnh từ `img.vietqr.io`.
  - Hỗ trợ tải lên **ảnh mã QR tĩnh cá nhân** (được ưu tiên hiển thị nếu có).
- Xuất phiếu báo cáo bằng nhiều cách:
  - **Tải ảnh PNG** từng học sinh (sử dụng `html2canvas`).
  - **Tạo báo cáo hàng loạt (ZIP)** cho toàn bộ học sinh đang học (sử dụng `JSZip`).
  - **In / Lưu PDF** trực tiếp từ trình duyệt.
  - **Sao chép tin nhắn Zalo** soạn sẵn để gửi nhanh cho phụ huynh.

### 6. Cài đặt (`Cài đặt`)
- Cấu hình thông tin giáo viên (tên, số điện thoại) và tài khoản ngân hàng nhận học phí (hỗ trợ 16 ngân hàng phổ biến: MB, TCB, VCB, VPB, ACB, BIDV, VBA, ICB, TPB, STB, VIB, HDB, MSB, OCB, SHB, EIB).
- Tùy chỉnh màu chủ đạo phiếu báo cáo (4 màu gợi ý hoặc chọn màu tự do) và câu nhắn mặc định cuối báo cáo.
- Sao lưu và khôi phục dữ liệu qua file `.json`.

---

## Cách sử dụng

Ứng dụng chạy hoàn toàn ở phía trình duyệt từ file [`index.html`](./index.html) kèm các module trong thư mục `css/` và `js/` (không cần bước build hay backend).

### Cách 1: Mở qua local server (Khuyên dùng)
Để trình duyệt (Chrome, Edge) kích hoạt **File System Access API** giúp tự động lưu thay đổi trực tiếp vào file `.json` trên ổ đĩa:

```bash
# Dùng Python
python3 -m http.server 8080

# Hoặc dùng Node.js
npx serve .
```

Sau đó mở trình duyệt và truy cập `http://localhost:8080`.

> Khi mở lần đầu, chọn **Tạo file mới** hoặc **Mở file dữ liệu có sẵn**. Trình duyệt sẽ ghi nhớ file gần nhất qua `IndexedDB` và tự động lưu mỗi khi dữ liệu thay đổi, đồng thời phát hiện xung đột nếu file bị chỉnh sửa từ bên ngoài.

### Cách 2: Mở trực tiếp file `index.html`
Bạn có thể mở trực tiếp [`index.html`](./index.html) bằng trình duyệt (`file://`) hoặc trên Safari / Firefox / điện thoại. Ứng dụng sẽ chuyển sang **chế độ dự phòng**:
- Nhập file `.json` có sẵn hoặc bấm **Bắt đầu ngay (Chế độ dự phòng)**.
- Bấm **Tải bản sao lưu** trước khi đóng tab để lưu dữ liệu `.json` về máy.

---

## Công nghệ & Thư viện sử dụng

- **HTML5 / CSS3 / Vanilla JavaScript** (không cần bước build hay backend).
- **File System Access API & IndexedDB**: Lưu trữ và đồng bộ dữ liệu trực tiếp với file `.json` cục bộ.
- **Thư viện CDN** (cần kết nối Internet để tải khi sử dụng các tính năng tương ứng):
  - [Be Vietnam Pro](https://fonts.google.com/specimen/Be+Vietnam+Pro) (Google Fonts)
  - [html2canvas (1.4.1)](https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js) — xuất phiếu báo cáo sang ảnh PNG
  - [JSZip (3.10.1)](https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js) — nén nhiều báo cáo PNG thành file ZIP
  - [qrcode (1.5.1)](https://cdn.jsdelivr.net/npm/qrcode@1.5.1/build/qrcode.min.js) — tạo mã VietQR chuẩn EMVCo cục bộ

---

## Cấu trúc dự án

```text
so-tay-gia-su/
├── index.html             # Khung giao diện HTML chính và các modal
├── css/
│   ├── base.css           # Biến màu, reset, layout chung, nút, form, bảng, modal
│   ├── schedule.css       # Giao diện lịch Tuần/Tháng và modal copy lịch theo ngày
│   ├── report.css         # Giao diện phiếu báo cáo học phí (830px) và trình chỉnh sửa
│   └── responsive.css     # Responsive cho tablet/mobile (bảng dạng thẻ) và CSS in ấn
├── js/
│   ├── utils.js           # Hằng số ngân hàng, tạo chuỗi VietQR EMVCo, định dạng ngày/tiền
│   ├── state.js           # Trạng thái toàn cục, IndexedDB và tự động lưu File System API
│   ├── storage.js         # Màn hình chào mừng, mở/tạo/nhập/sao lưu file JSON, xử lý xung đột
│   ├── navigation.js      # Chuyển tab, modal, toast và đồng bộ dropdown
│   ├── billing.js         # Engine tính số buổi, số giờ, điều chỉnh và tổng học phí
│   ├── dashboard.js       # Tab Tổng quan và biểu đồ cột thu nhập 6 tháng
│   ├── schedule.js        # Tab Lịch dạy (Tuần/Tháng), cảnh báo trùng giờ và CRUD buổi học
│   ├── copy-schedule.js   # Chức năng Copy lịch theo ngày và sao chép lịch dạng văn bản
│   ├── students.js        # Tab Quản lý học sinh (tìm kiếm, lọc, thêm/sửa/xóa)
│   ├── tuition.js         # Tab Tính tiền & Thanh toán, điều chỉnh học phí, in bảng kê
│   ├── report.js          # Trình soạn thảo nhận xét, lộ trình, xem trước báo cáo tự co giãn
│   ├── report-export.js   # Tạo VietQR an toàn CORS, xuất ảnh PNG, ZIP hàng loạt, in/Zalo
│   ├── settings.js        # Tab Cài đặt giáo viên, ngân hàng, màu chủ đạo và QR tĩnh
│   └── main.js            # Khởi chạy ứng dụng và ResizeObserver cho biểu đồ/báo cáo
└── README.md              # Tài liệu hướng dẫn dự án
```
