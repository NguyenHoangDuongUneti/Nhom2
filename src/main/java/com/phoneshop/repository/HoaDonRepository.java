package com.phoneshop.repository;

import com.phoneshop.entity.HoaDon;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface HoaDonRepository extends JpaRepository<HoaDon, Integer>, JpaSpecificationExecutor<HoaDon> {
    List<HoaDon> findByMaNguoiDungOrderByNgayLapDescMaHoaDonDesc(Integer maNguoiDung);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select h from HoaDon h where h.maHoaDon = :id")
    Optional<HoaDon> findByIdForUpdate(@Param("id") Integer id);
}
