package com.phoneshop.service;

import com.phoneshop.common.ApiException;
import com.phoneshop.common.Status;
import com.phoneshop.entity.SanPham;
import com.phoneshop.repository.SanPhamRepository;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Báo cáo doanh thu và tồn kho (khớp sp_DoanhThu, vw_TonKho). Chỉ tính đơn "Đã giao". */
@Service
public class ReportService {
    public record DailyRevenue(LocalDate ngay, long soHoaDon, long doanhThu) {}

    public record TopProduct(int maSanPham, String tenSanPham, long soLuongBan, long doanhThu) {}

    public record RevenueReport(LocalDate tuNgay, LocalDate denNgay, long tongSoHoaDon, long tongDoanhThu,
                                long loiNhuanGop, List<DailyRevenue> theoNgay, List<TopProduct> banChay) {}

    public record InventoryRow(int maSanPham, String tenSanPham, String tenDanhMuc, long giaNhap, long giaBan,
                               int soLuongTon, long giaTriTonKho, boolean dangBan) {}

    public record InventoryReport(long tongSoLuong, long tongGiaTri, List<InventoryRow> items) {}

    private final JdbcTemplate jdbc;
    private final SanPhamRepository sanPhamRepo;

    public ReportService(JdbcTemplate jdbc, SanPhamRepository sanPhamRepo) {
        this.jdbc = jdbc;
        this.sanPhamRepo = sanPhamRepo;
    }

    @Transactional(readOnly = true)
    public RevenueReport revenue(LocalDate from, LocalDate to) {
        if (from == null || to == null) throw ApiException.bad("Vui lòng chọn khoảng thời gian.");
        if (to.isBefore(from)) throw ApiException.bad("Ngày kết thúc phải sau hoặc bằng ngày bắt đầu.");
        if (ChronoUnit.DAYS.between(from, to) > 3660) throw ApiException.bad("Khoảng thời gian tối đa là 10 năm.");

        Timestamp start = Timestamp.valueOf(from.atStartOfDay());
        Timestamp end = Timestamp.valueOf(to.plusDays(1).atStartOfDay());   // nửa khoảng [from, to+1)
        String done = Status.DA_GIAO;

        List<DailyRevenue> daily = jdbc.query("""
                SELECT CAST(NgayLap AS DATE) AS Ngay, COUNT(*) AS SoHoaDon, SUM(TongTien) AS DoanhThu
                FROM HOA_DON
                WHERE TrangThai = ? AND NgayLap >= ? AND NgayLap < ?
                GROUP BY CAST(NgayLap AS DATE)
                ORDER BY Ngay
                """,
                (rs, i) -> new DailyRevenue(rs.getDate("Ngay").toLocalDate(), rs.getLong("SoHoaDon"),
                        rs.getLong("DoanhThu")),
                done, start, end);

        long[] sum = jdbc.queryForObject("""
                SELECT COUNT(DISTINCT h.MaHoaDon) AS N,
                       ISNULL(SUM(c.SoLuong * c.DonGia), 0) AS DoanhThu,
                       ISNULL(SUM(c.SoLuong * (c.DonGia - s.GiaNhap)), 0) AS LoiNhuan
                FROM HOA_DON h
                JOIN CHI_TIET_HOA_DON c ON c.MaHoaDon = h.MaHoaDon
                JOIN SAN_PHAM s ON s.MaSanPham = c.MaSanPham
                WHERE h.TrangThai = ? AND h.NgayLap >= ? AND h.NgayLap < ?
                """,
                (rs, i) -> new long[]{rs.getLong("N"), rs.getLong("DoanhThu"), rs.getLong("LoiNhuan")},
                done, start, end);

        List<TopProduct> top = jdbc.query("""
                SELECT TOP 5 s.MaSanPham, s.TenSanPham, SUM(c.SoLuong) AS SL, SUM(c.SoLuong * c.DonGia) AS DT
                FROM HOA_DON h
                JOIN CHI_TIET_HOA_DON c ON c.MaHoaDon = h.MaHoaDon
                JOIN SAN_PHAM s ON s.MaSanPham = c.MaSanPham
                WHERE h.TrangThai = ? AND h.NgayLap >= ? AND h.NgayLap < ?
                GROUP BY s.MaSanPham, s.TenSanPham
                ORDER BY SUM(c.SoLuong) DESC, SUM(c.SoLuong * c.DonGia) DESC
                """,
                (rs, i) -> new TopProduct(rs.getInt("MaSanPham"), rs.getString("TenSanPham"), rs.getLong("SL"),
                        rs.getLong("DT")),
                done, start, end);

        return new RevenueReport(from, to, sum[0], sum[1], sum[2], daily, top);
    }

    @Transactional(readOnly = true)
    public InventoryReport inventory() {
        List<SanPham> all = sanPhamRepo.findAll(Sort.by("soLuongTon").ascending().and(Sort.by("tenSanPham")));
        List<InventoryRow> rows = all.stream()
                .map(s -> new InventoryRow(s.maSanPham, s.tenSanPham, s.danhMuc.tenDanhMuc, Util.nz(s.giaNhap),
                        Util.nz(s.giaBan), s.soLuongTon, Util.nz(s.giaNhap) * s.soLuongTon,
                        Boolean.TRUE.equals(s.trangThai)))
                .sorted(Comparator.comparingInt(InventoryRow::soLuongTon).thenComparing(InventoryRow::tenSanPham))
                .toList();
        long qty = rows.stream().mapToLong(InventoryRow::soLuongTon).sum();
        long value = rows.stream().mapToLong(InventoryRow::giaTriTonKho).sum();
        return new InventoryReport(qty, value, rows);
    }
}
