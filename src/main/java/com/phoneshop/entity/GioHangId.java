package com.phoneshop.entity;

import java.io.Serializable;
import java.util.Objects;

public class GioHangId implements Serializable {
    public Integer maNguoiDung;
    public Integer maSanPham;

    public GioHangId() {}

    public GioHangId(Integer maNguoiDung, Integer maSanPham) {
        this.maNguoiDung = maNguoiDung;
        this.maSanPham = maSanPham;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof GioHangId other)) return false;
        return Objects.equals(maNguoiDung, other.maNguoiDung) && Objects.equals(maSanPham, other.maSanPham);
    }

    @Override
    public int hashCode() {
        return Objects.hash(maNguoiDung, maSanPham);
    }
}
