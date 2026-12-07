package com.phoneshop.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "SAN_PHAM")
public class SanPham {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "MaSanPham")
    public Integer maSanPham;

    @Column(name = "TenSanPham")
    public String tenSanPham;

    @Column(name = "GiaBan")
    public Long giaBan;

    @Column(name = "GiaNhap")
    public Long giaNhap;

    @Column(name = "SoLuongTon")
    public Integer soLuongTon;

    @Column(name = "HinhAnh")
    public String hinhAnh;

    @Column(name = "MoTa")
    public String moTa;

    @Column(name = "ThongSoKyThuat")
    public String thongSoKyThuat;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "MaDanhMuc")
    public DanhMuc danhMuc;

    @Column(name = "TrangThai")
    public Boolean trangThai;

    @Column(name = "NgayTao")
    public LocalDateTime ngayTao;

    @PrePersist
    void prePersist() {
        if (ngayTao == null) ngayTao = LocalDateTime.now();
    }
}
