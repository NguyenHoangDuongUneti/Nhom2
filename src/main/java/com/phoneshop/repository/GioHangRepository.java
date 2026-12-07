package com.phoneshop.repository;

import com.phoneshop.entity.GioHang;
import com.phoneshop.entity.GioHangId;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface GioHangRepository extends JpaRepository<GioHang, GioHangId> {
    List<GioHang> findByMaNguoiDung(Integer maNguoiDung);

    Optional<GioHang> findByMaNguoiDungAndMaSanPham(Integer maNguoiDung, Integer maSanPham);

    @Modifying
    @Query("delete from GioHang g where g.maNguoiDung = :u")
    void xoaTheoNguoiDung(@Param("u") Integer u);

    @Modifying
    @Query("delete from GioHang g where g.maSanPham = :p")
    void xoaTheoSanPham(@Param("p") Integer p);
}
