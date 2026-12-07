package com.phoneshop.repository;

import com.phoneshop.entity.ChiTietPhieuNhap;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ChiTietPhieuNhapRepository extends JpaRepository<ChiTietPhieuNhap, Integer> {
    List<ChiTietPhieuNhap> findByMaPhieuNhap(Integer maPhieuNhap);

    List<ChiTietPhieuNhap> findByMaPhieuNhapIn(Collection<Integer> maPhieuNhap);

    boolean existsByMaSanPham(Integer maSanPham);
}
