# VistaX Workspace

Web quản lý công việc theo tầng **Khách hàng › Dự án › Bước › Việc › Các bước nhỏ**, có công nợ và báo cáo tuần cho BOD.

Nhánh `vistax-workspace` độc lập, không chung lịch sử và không gộp với nhánh `main` (bản Sale Admin đang chạy trên Google).

## Các phần
| Phần | Dùng để |
|---|---|
| Hôm nay | Việc trễ, việc trong ngày, khoản cần nhắc thanh toán, báo giá chờ phản hồi |
| Việc | Danh sách và lịch tháng |
| Dự án | Bảng theo 7 bước: Brief, Chào giá, Đàm phán, Ký hợp đồng, Triển khai, Thu công nợ, Hoàn tất |
| Công nợ | Từng đợt thanh toán, nhắc khách, ghi thu tiền |
| Báo cáo | Tuần/tháng, kiểm tra dữ liệu thiếu, chốt số, trình bày, sao chép email |

## Nơi chạy và nơi lưu dữ liệu
`index.html` là toàn bộ giao diện và logic. Trang chạy trên Claude (artifact) và lưu dữ liệu qua `window.claude`:

- `db`: các bộ `deals`, `tasks`, `notes`, `reports`, `logs`, `config`
- `mcp`: đọc file Checklist trên Google Sheets để đối chiếu
- `downloads`: tải CSV và bản sao lưu

Mở file này ngoài Claude (máy tính, GitHub Pages) thì giao diện hiện nhưng **không có dữ liệu và không lưu được**, cho tới khi nối một cơ sở dữ liệu khác.

## Không đưa lên repo
Repo đang công khai, nên không commit dữ liệu khách hàng, công nợ, file sao lưu JSON hay CSV. ID file Checklist đã thay bằng `DAN_ID_GOOGLE_SHEET_CHECKLIST_VAO_DAY`; điền lại khi đưa code vào bản chạy thật.

## Nguồn mở
Icon: [Lucide](https://github.com/lucide-icons/lucide), giấy phép ISC.
