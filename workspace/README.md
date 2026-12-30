# VistaX Workspace

Web quản lý công việc theo tầng **Khách hàng › Dự án › Bước › Việc › Các bước nhỏ**, có công nợ và báo cáo tuần cho BOD.

Nằm trọn trong thư mục `workspace/`. Các file ở thư mục gốc thuộc bản Sale Admin đang chạy, không liên quan.

## Hai cách chạy
| | Bản Google (dùng hằng ngày) | Mở thẳng từ GitHub |
|---|---|---|
| Dữ liệu | Google Sheet riêng "VistaX Workspace – Dữ liệu" | Trình duyệt của máy đang mở |
| Dùng chung nhiều người | Có, làm mới mỗi 45 giây | Không |
| Đối chiếu Checklist | Có | Không |
| Địa chỉ | Link web app sau khi triển khai | https://phanlyquynhanh-coder.github.io/sale-admin-vistax/workspace/ |

## Cài bản Google (một lần)
1. script.google.com → Dự án mới → đặt tên "VistaX Workspace".
2. Dán `apps-script/Code.gs` vào Code.gs, điền `CHECKLIST_ID`. Thêm file HTML tên `Index`, dán `apps-script/Index.html`.
3. Chọn hàm `setup` → Chạy → cấp quyền.
4. Triển khai → Tùy chọn triển khai mới → Ứng dụng web. Thực thi bằng: **Người dùng truy cập ứng dụng web**. Người có quyền truy cập: **Bất kỳ ai có Tài khoản Google**.
5. Mở link web app → Cài đặt → **Khôi phục từ file** → chọn bản sao lưu JSON.

Thêm đồng nghiệp: chia sẻ quyền Chỉnh sửa file "VistaX Workspace – Dữ liệu" và quyền Xem file Checklist cho email của họ, rồi gửi link web app.

## Các file
- `index.html`: giao diện và logic. Đẩy lên `main` là cả hai bản tự nhận sau vài phút.
- `storage.js`: lớp lưu dữ liệu (Google Sheet hoặc trình duyệt).
- `apps-script/`: mã cho Google Apps Script. Sửa thì phải dán lại và triển khai phiên bản mới.

## Không đưa lên repo
Repo đang công khai: không commit file sao lưu JSON, CSV, dữ liệu khách hàng hay ID file Checklist.

Icon: [Lucide](https://github.com/lucide-icons/lucide), giấy phép ISC.
