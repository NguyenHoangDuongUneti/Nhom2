package com.phoneshop.repository;

import com.phoneshop.entity.DanhMuc;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DanhMucRepository extends JpaRepository<DanhMuc, Integer> {
    boolean existsByTenDanhMuc(String tenDanhMuc);

    boolean existsByTenDanhMucAndMaDanhMucNot(String tenDanhMuc, Integer maDanhMuc);
}
