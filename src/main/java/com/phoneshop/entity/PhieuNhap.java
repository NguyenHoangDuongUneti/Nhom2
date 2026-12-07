package com.phoneshop.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "PHIEU_NHAP")
public class PhieuNhap {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "MaPhieuNhap")
    public Integer maPhieuNhap;

    @Column(name = "MaNhaCungCap")
    public Integer maNhaCungCap;

    /** Admin lập phiếu. */
    @Column(name = "MaNguoiDung")
    public Integer maNguoiDung;

    @Column(name = "NgayNhap")
    public LocalDateTime ngayNhap;

    @Column(name = "TongTien")
    public Long tongTien;

    @Column(name = "TrangThai")
    public String trangThai;

    @Column(name = "GhiChu")
    public String ghiChu;

    @PrePersist
    void prePersist() {
        if (ngayNhap == null) ngayNhap = LocalDateTime.now();
    }
}
