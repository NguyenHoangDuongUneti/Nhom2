package com.phoneshop.repository;

import com.phoneshop.entity.SanPham;
import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SanPhamRepository extends JpaRepository<SanPham, Integer>, JpaSpecificationExecutor<SanPham> {

    /** Khóa dòng sản phẩm (UPDLOCK) để tránh bán vượt tồn kho khi nhiều người đặt cùng lúc. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from SanPham s where s.maSanPham = :id")
    Optional<SanPham> findByIdForUpdate(@Param("id") Integer id);

    @Query("select count(s) from SanPham s where s.danhMuc.maDanhMuc = :id")
    long demTheoDanhMuc(@Param("id") Integer id);
}
