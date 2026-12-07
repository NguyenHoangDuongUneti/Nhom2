package com.phoneshop.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "GIO_HANG")
@IdClass(GioHangId.class)
public class GioHang {
    @Id
    @Column(name = "MaNguoiDung")
    public Integer maNguoiDung;

    @Id
    @Column(name = "MaSanPham")
    public Integer maSanPham;

    @Column(name = "SoLuong")
    public Integer soLuong;

    @Column(name = "NgayThem")
    public LocalDateTime ngayThem;

    @PrePersist
    void prePersist() {
        if (ngayThem == null) ngayThem = LocalDateTime.now();
    }
}
