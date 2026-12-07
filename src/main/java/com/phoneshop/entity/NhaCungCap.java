package com.phoneshop.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "NHA_CUNG_CAP")
public class NhaCungCap {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "MaNhaCungCap")
    public Integer maNhaCungCap;

    @Column(name = "TenNhaCungCap")
    public String tenNhaCungCap;

    @Column(name = "DiaChi")
    public String diaChi;

    @Column(name = "SoDienThoai")
    public String soDienThoai;

    @Column(name = "Email")
    public String email;

    @Column(name = "TrangThai")
    public Boolean trangThai;
}
