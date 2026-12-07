package com.phoneshop.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "HOA_DON")
public class HoaDon {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "MaHoaDon")
    public Integer maHoaDon;

    /** Khách hàng (null nếu khách vãng lai mua tại quầy). */
    @Column(name = "MaNguoiDung")
    public Integer maNguoiDung;

    /** Nhân viên xử lý / lập hóa đơn. */
    @Column(name = "MaNhanVien")
    public Integer maNhanVien;

    @Column(name = "NgayLap")
    public LocalDateTime ngayLap;

    @Column(name = "TongTien")
    public Long tongTien;

    @Column(name = "TrangThai")
    public String trangThai;

    /** Online | TaiQuay */
    @Column(name = "LoaiHoaDon")
    public String loaiHoaDon;

    @Column(name = "TenNguoiNhan")
    public String tenNguoiNhan;

    @Column(name = "SoDienThoaiNhan")
    public String soDienThoaiNhan;

    @Column(name = "DiaChiGiao")
    public String diaChiGiao;

    @Column(name = "GhiChu")
    public String ghiChu;

    @Column(name = "NgayCapNhat")
    public LocalDateTime ngayCapNhat;

    @PrePersist
    void prePersist() {
        if (ngayLap == null) ngayLap = LocalDateTime.now();
    }
}
