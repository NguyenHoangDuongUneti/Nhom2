package com.phoneshop.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "CHI_TIET_HOA_DON")
public class ChiTietHoaDon {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "MaChiTiet")
    public Integer maChiTiet;

    @Column(name = "MaHoaDon")
    public Integer maHoaDon;

    @Column(name = "MaSanPham")
    public Integer maSanPham;

    @Column(name = "SoLuong")
    public Integer soLuong;

    /** Đơn giá tại thời điểm mua. */
    @Column(name = "DonGia")
    public Long donGia;
}
