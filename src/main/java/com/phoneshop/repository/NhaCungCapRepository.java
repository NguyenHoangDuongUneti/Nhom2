package com.phoneshop.repository;

import com.phoneshop.entity.NhaCungCap;
import org.springframework.data.jpa.repository.JpaRepository;

public interface NhaCungCapRepository extends JpaRepository<NhaCungCap, Integer> {
    boolean existsByTenNhaCungCap(String tenNhaCungCap);

    boolean existsByTenNhaCungCapAndMaNhaCungCapNot(String tenNhaCungCap, Integer maNhaCungCap);
}
