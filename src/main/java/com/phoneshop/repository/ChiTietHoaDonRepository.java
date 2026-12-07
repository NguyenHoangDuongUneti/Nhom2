package com.phoneshop.repository;

import com.phoneshop.entity.ChiTietHoaDon;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ChiTietHoaDonRepository extends JpaRepository<ChiTietHoaDon, Integer> {
    List<ChiTietHoaDon> findByMaHoaDon(Integer maHoaDon);

    List<ChiTietHoaDon> findByMaHoaDonIn(Collection<Integer> maHoaDon);

    boolean existsByMaSanPham(Integer maSanPham);
}
