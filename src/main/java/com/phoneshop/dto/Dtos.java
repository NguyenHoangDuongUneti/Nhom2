package com.phoneshop.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.phoneshop.entity.NguoiDung;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDateTime;
import java.util.List;

/** Toàn bộ request/response của API gom về một chỗ. */
public final class Dtos {
    private Dtos() {}

    // ---------- Xác thực & người dùng ----------
    public record LoginRequest(@NotBlank String tenDangNhap, @NotBlank String matKhau) {}

    public record RegisterRequest(
            @NotBlank @Size(min = 3, max = 50) @Pattern(regexp = "^[A-Za-z0-9_.]+$") String tenDangNhap,
            @NotBlank @Size(min = 6, max = 100) String matKhau,
            @NotBlank @Size(max = 100) String hoTen,
            @NotBlank @Email @Size(max = 100) String email,
            @Pattern(regexp = "^$|^[0-9+]{8,15}$") String soDienThoai,
            @Size(max = 255) String diaChi) {}

    public record UserDto(
            Integer maNguoiDung, String tenDangNhap, String hoTen, String email, String soDienThoai,
            String diaChi, String vaiTro, Boolean trangThai, LocalDateTime ngayTao) {
        public static UserDto of(NguoiDung u) {
            return new UserDto(u.maNguoiDung, u.tenDangNhap, u.hoTen, u.email, u.soDienThoai,
                    u.diaChi, u.vaiTro, u.trangThai, u.ngayTao);
        }
    }

    public record AuthResponse(String token, UserDto user) {}

    public record ProfileRequest(
            @NotBlank @Size(max = 100) String hoTen,
            @NotBlank @Email @Size(max = 100) String email,
            @Pattern(regexp = "^$|^[0-9+]{8,15}$") String soDienThoai,
            @Size(max = 255) String diaChi) {}

    public record PasswordRequest(
            @NotBlank String matKhauCu,
            @NotBlank @Size(min = 6, max = 100) String matKhauMoi) {}

    public record AdminUserCreate(
            @NotBlank @Size(min = 3, max = 50) @Pattern(regexp = "^[A-Za-z0-9_.]+$") String tenDangNhap,
            @NotBlank @Size(min = 6, max = 100) String matKhau,
            @NotBlank @Size(max = 100) String hoTen,
            @NotBlank @Email @Size(max = 100) String email,
            @Pattern(regexp = "^$|^[0-9+]{8,15}$") String soDienThoai,
            @NotBlank @Pattern(regexp = "^(Admin|Staff|Customer)$") String vaiTro) {}

    public record AdminUserUpdate(
            @NotBlank @Size(max = 100) String hoTen,
            @NotBlank @Email @Size(max = 100) String email,
            @Pattern(regexp = "^$|^[0-9+]{8,15}$") String soDienThoai,
            @NotBlank @Pattern(regexp = "^(Admin|Staff|Customer)$") String vaiTro,
            Boolean trangThai,
            @Size(min = 6, max = 100) String matKhauMoi) {}

    // ---------- Danh mục & sản phẩm ----------
    public record CategoryDto(Integer maDanhMuc, String tenDanhMuc, String moTa) {}

    public record CategoryRequest(
            @NotBlank @Size(max = 100) String tenDanhMuc,
            @Size(max = 500) String moTa) {}

    /** giaNhap chỉ có giá trị trong API quản trị; API công khai để null và bị loại khỏi JSON. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record ProductDto(
            Integer maSanPham, String tenSanPham, Long giaBan, Long giaNhap, Integer soLuongTon,
            String hinhAnh, String moTa, String thongSoKyThuat, Integer maDanhMuc, String tenDanhMuc,
            Boolean trangThai) {}

    public record ProductRequest(
            @NotBlank @Size(max = 150) String tenSanPham,
            @NotNull @Min(0) Long giaBan,
            @Min(0) Long giaNhap,
            @Size(max = 255) String hinhAnh,
            String moTa,
            String thongSoKyThuat,
            @NotNull Integer maDanhMuc,
            Boolean trangThai) {}

    // ---------- Giỏ hàng ----------
    public record CartItemDto(
            Integer maSanPham, String tenSanPham, String hinhAnh, Long donGia, Integer soLuong,
            Integer soLuongTon, Long thanhTien) {}

    public record CartDto(List<CartItemDto> items, Long tongTien, int tongSoLuong) {}

    public record CartAddRequest(
            @NotNull Integer maSanPham,
            @NotNull @Min(1) @Max(100) Integer soLuong) {}

    public record CartUpdateRequest(@NotNull @Min(1) @Max(100) Integer soLuong) {}

    // ---------- Đơn hàng / hóa đơn ----------
    public record CheckoutRequest(
            @NotBlank @Size(max = 100) String tenNguoiNhan,
            @NotBlank @Pattern(regexp = "^[0-9+]{8,15}$") String soDienThoaiNhan,
            @NotBlank @Size(max = 255) String diaChiGiao,
            @Size(max = 500) String ghiChu) {}

    public record OrderItemDto(Integer maSanPham, String tenSanPham, Integer soLuong, Long donGia, Long thanhTien) {}

    public record OrderDto(
            Integer maHoaDon, Integer maNguoiDung, String tenKhachHang, Integer maNhanVien, String tenNhanVien,
            LocalDateTime ngayLap, Long tongTien, String trangThai, String loaiHoaDon, String tenNguoiNhan,
            String soDienThoaiNhan, String diaChiGiao, String ghiChu, List<OrderItemDto> items) {}

    public record StatusRequest(@NotBlank String trangThai) {}

    public record LineRequest(@NotNull Integer maSanPham, @NotNull @Min(1) @Max(100) Integer soLuong) {}

    public record CounterSaleRequest(Integer maKhachHang, @NotEmpty @Valid List<LineRequest> items) {}

    // ---------- Nhà cung cấp & nhập kho ----------
    public record SupplierDto(
            Integer maNhaCungCap, String tenNhaCungCap, String diaChi, String soDienThoai, String email,
            Boolean trangThai) {}

    public record SupplierRequest(
            @NotBlank @Size(max = 150) String tenNhaCungCap,
            @Size(max = 255) String diaChi,
            @Pattern(regexp = "^$|^[0-9+]{8,15}$") String soDienThoai,
            @Email @Size(max = 100) String email,
            Boolean trangThai) {}

    public record ImportLine(
            @NotNull Integer maSanPham,
            @NotNull @Min(1) Integer soLuong,
            @NotNull @Min(0) Long donGiaNhap) {}

    public record ImportRequest(
            @NotNull Integer maNhaCungCap,
            @Size(max = 500) String ghiChu,
            @NotEmpty @Valid List<ImportLine> items) {}

    public record ImportItemDto(Integer maSanPham, String tenSanPham, Integer soLuong, Long donGiaNhap, Long thanhTien) {}

    public record ImportDto(
            Integer maPhieuNhap, Integer maNhaCungCap, String tenNhaCungCap, Integer maNguoiDung,
            String tenNguoiLap, LocalDateTime ngayNhap, Long tongTien, String trangThai, String ghiChu,
            List<ImportItemDto> items) {}
}
