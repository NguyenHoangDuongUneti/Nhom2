# Phone Shop - Web quản lý kinh doanh mua bán điện thoại

Người thực hiện:
- Trương Thanh Bình 
- Nguyễn Hoàng Dương 
- Phạm Văn Đức 
- Đinh Văn Hoạt 
- Bùi Mạnh Hiếu 

Java Spring Boot 3 (REST API + JWT) · HTML/CSS/JavaScript thuần · SQL Server.

## 1. Yêu cầu

- JDK 17 trở lên, Maven 3.9 trở lên
- SQL Server 2016 trở lên (bản Express hoặc Developer đều được), bật TCP/IP cổng 1433, bật đăng nhập SQL Server (mixed mode)

## 2. Tạo cơ sở dữ liệu

Mở `database/QuanLyDienThoai.sql` trong SSMS hoặc Azure Data Studio và chạy toàn bộ (trên server chưa có CSDL `QuanLyDienThoai`). Script tạo bảng, ràng buộc, chỉ mục, view, stored procedure và dữ liệu mẫu (4 danh mục, 6 điện thoại, 2 nhà cung cấp, 1 phiếu nhập đã xác nhận, 2 hóa đơn).

## 3. Cấu hình kết nối

Mặc định trong `src/main/resources/application.properties`. Nên ghi đè bằng biến môi trường:

| Biến | Ý nghĩa | Mặc định |
|---|---|---|
| `DB_URL` | chuỗi JDBC | `jdbc:sqlserver://localhost:1433;databaseName=QuanLyDienThoai;encrypt=true;trustServerCertificate=true` |
| `DB_USER` | tài khoản SQL Server | `sa` |
| `DB_PASSWORD` | mật khẩu | `YourStrong@Passw0rd` (đổi lại cho đúng máy bạn) |
| `JWT_SECRET` | khóa ký JWT, ít nhất 32 ký tự | giá trị tạm, **bắt buộc đổi khi triển khai thật** |
| `JWT_EXPIRATION_MINUTES` | thời hạn đăng nhập | 480 |
| `UPLOAD_DIR` | thư mục lưu ảnh sản phẩm | `uploads` |
| `PORT` | cổng web | 8080 |

## 4. Chạy

```bash
cd phone-shop
mvn spring-boot:run
```

Mở http://localhost:8080. Giao diện và API chạy chung một cổng (giao diện nằm trong `src/main/resources/static`).

## 5. Tài khoản mẫu

Script SQL lưu mật khẩu giữ chỗ; lần chạy đầu, ứng dụng tự thay bằng mật khẩu BCrypt dưới đây. **Hãy đổi mật khẩu trước khi dùng thật.**

| Vai trò | Tên đăng nhập | Mật khẩu |
|---|---|---|
| Admin | `admin` | `Admin@123` |
| Staff | `nhanvien1` | `Staff@123` |
| Customer | `khach1`, `khach2` | `Khach@123` |

## 6. Chức năng theo vai trò

- **Khách vãng lai**: xem sản phẩm, tìm theo tên, lọc theo thương hiệu và khoảng giá, xem chi tiết.
- **Khách hàng**: đăng ký, đăng nhập, sửa thông tin cá nhân, đổi mật khẩu, giỏ hàng, đặt hàng, lịch sử mua hàng.
- **Nhân viên** (`/staff.html`): xác nhận hoặc hủy đơn online (hủy thì hoàn tồn kho), cập nhật Đang giao / Đã giao, lập hóa đơn bán tại quầy.
- **Admin** (`/admin.html`): quản lý danh mục, sản phẩm (giá, ảnh, thông số), tài khoản và phân quyền, nhà cung cấp, phiếu nhập kho (lập, xác nhận, hủy), báo cáo doanh thu theo khoảng ngày và tồn kho.

Luồng trạng thái đơn online: `Chờ duyệt → Đang giao → Đã giao`, hoặc `Chờ duyệt → Đã hủy`. Tồn kho trừ khi đặt hàng, cộng lại khi hủy, và chỉ tăng khi phiếu nhập được xác nhận.

## 7. API chính

| Nhóm | Đường dẫn | Quyền |
|---|---|---|
| Xác thực | `POST /api/auth/register`, `POST /api/auth/login`, `GET/PUT /api/me`, `PUT /api/me/password` | công khai / đã đăng nhập |
| Cửa hàng | `GET /api/categories`, `GET /api/products?q=&categoryId=&minPrice=&maxPrice=&sort=`, `GET /api/products/{id}` | công khai |
| Khách | `/api/cart`, `/api/cart/items`, `POST/GET /api/orders` | Customer |
| Nhân viên | `/api/staff/orders`, `PUT /api/staff/orders/{id}/status`, `POST /api/staff/orders/counter`, `GET /api/staff/customers` | Staff, Admin |
| Quản trị | `/api/admin/categories`, `products`, `uploads`, `users`, `suppliers`, `imports`, `reports/revenue`, `reports/inventory` | Admin |

Lỗi trả về dạng `{"message": "..."}` kèm mã HTTP: 400 dữ liệu sai, 401 chưa đăng nhập hoặc sai mật khẩu, 403 không đủ quyền, 404 không tìm thấy, 409 xung đột (hết hàng, trùng dữ liệu).

## 8. Đối chiếu các trường hợp kiểm thử của dự án

| Trường hợp | Kết quả mong đợi |
|---|---|
| Khách đăng nhập sai mật khẩu | 401 "Tên đăng nhập hoặc mật khẩu không đúng." |
| Tìm theo thương hiệu và khoảng giá | `GET /api/products?categoryId=2&minPrice=5000000&maxPrice=25000000` |
| Đặt hàng khi sản phẩm hết hàng | thêm vào giỏ hoặc đặt hàng đều trả 409 "đã hết hàng", không tạo đơn |
| Nhân viên xác nhận hoặc hủy đơn | đổi trạng thái đúng luồng; hủy hoàn lại tồn kho |
| Admin thêm sản phẩm và nhập kho | sản phẩm mới tồn 0; lập phiếu rồi xác nhận thì tồn tăng, giá nhập cập nhật |
| Khách vào trang quản trị | API trả 403; trang `admin.html` hiện thông báo không có quyền |
| Doanh thu theo khoảng thời gian | `GET /api/admin/reports/revenue?from=2026-12-01&to=2026-12-31` (chỉ tính đơn Đã giao) |

## 9. Cấu trúc thư mục

```
database/QuanLyDienThoai.sql      Script SQL Server
src/main/java/com/phoneshop/
  entity/  repository/  dto/      Mô hình dữ liệu
  service/                        Nghiệp vụ (giao dịch, khóa dòng chống bán vượt tồn kho)
  controller/                     REST API
  security/  config/              JWT, phân quyền, cấu hình
src/main/resources/static/        Giao diện HTML, css/, js/
```

## 10. Lưu ý bảo mật

- Mật khẩu lưu bằng BCrypt; API công khai không trả giá nhập.
- Quyền được kiểm tra ở máy chủ (Spring Security); việc ẩn hiện menu ở giao diện chỉ để tiện dùng.
- Tải ảnh lên chỉ nhận JPG/PNG/GIF/WEBP (kiểm tra cả đuôi tệp và chữ ký tệp), tối đa 5MB.
- Dùng HTTPS và đặt `JWT_SECRET`, `DB_PASSWORD` qua biến môi trường khi triển khai.
