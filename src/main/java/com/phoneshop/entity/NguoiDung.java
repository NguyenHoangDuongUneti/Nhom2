package com.phoneshop.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "NGUOI_DUNG")
public class NguoiDung {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "MaNguoiDung")
    public Integer maNguoiDung;

    @Column(name = "TenDangNhap")
    public String tenDangNhap;

    /** Chuỗi đã băm BCrypt, không bao giờ trả ra API. */
    @Column(name = "MatKhau")
    public String matKhau;

    @Column(name = "HoTen")
    public String hoTen;

    @Column(name = "Email")
    public String email;

    @Column(name = "SoDienThoai")
    public String soDienThoai;

    @Column(name = "DiaChi")
    public String diaChi;

    /** Admin | Staff | Customer */
    @Column(name = "VaiTro")
    public String vaiTro;

    @Column(name = "TrangThai")
    public Boolean trangThai;

    @Column(name = "NgayTao")
    public LocalDateTime ngayTao;

    @PrePersist
    void prePersist() {
        if (ngayTao == null) ngayTao = LocalDateTime.now();
    }
}
