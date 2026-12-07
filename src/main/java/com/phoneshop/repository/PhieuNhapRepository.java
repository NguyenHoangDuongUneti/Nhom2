package com.phoneshop.repository;

import com.phoneshop.entity.PhieuNhap;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PhieuNhapRepository extends JpaRepository<PhieuNhap, Integer> {
    List<PhieuNhap> findAllByOrderByNgayNhapDesc();

    boolean existsByMaNhaCungCap(Integer maNhaCungCap);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from PhieuNhap p where p.maPhieuNhap = :id")
    Optional<PhieuNhap> findByIdForUpdate(@Param("id") Integer id);
}
