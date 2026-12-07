package com.phoneshop.entity;

import jakarta.persistence.*;

/** Entity dùng field public + truy cập theo field (không cần getter/setter). */
@Entity
@Table(name = "DANH_MUC")
public class DanhMuc {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "MaDanhMuc")
    public Integer maDanhMuc;

    @Column(name = "TenDanhMuc")
    public String tenDanhMuc;

    @Column(name = "MoTa")
    public String moTa;
}
