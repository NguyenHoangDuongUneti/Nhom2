package com.phoneshop.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "CHI_TIET_PHIEU_NHAP")
public class ChiTietPhieuNhap {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "MaChiTiet")
    public Integer maChiTiet;

    @Column(name = "MaPhieuNhap")
    public Integer maPhieuNhap;

    @Column(name = "MaSanPham")
    public Integer maSanPham;

    @Column(name = "SoLuong")
    public Integer soLuong;

    @Column(name = "DonGiaNhap")
    public Long donGiaNhap;
}
