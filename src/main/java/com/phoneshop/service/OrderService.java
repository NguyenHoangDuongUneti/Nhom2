package com.phoneshop.service;

import com.phoneshop.common.ApiException;
import com.phoneshop.common.Status;
import com.phoneshop.dto.Dtos.*;
import com.phoneshop.entity.ChiTietHoaDon;
import com.phoneshop.entity.GioHang;
import com.phoneshop.entity.HoaDon;
import com.phoneshop.entity.NguoiDung;
import com.phoneshop.entity.SanPham;
import com.phoneshop.repository.ChiTietHoaDonRepository;
import com.phoneshop.repository.GioHangRepository;
import com.phoneshop.repository.HoaDonRepository;
import com.phoneshop.repository.NguoiDungRepository;
import com.phoneshop.repository.SanPhamRepository;
import jakarta.persistence.criteria.Predicate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Nghiệp vụ đơn hàng. Quy tắc giống các stored procedure trong QuanLyDienThoai.sql
 * (sp_DatHangTuGioHang, sp_LapHoaDonTaiQuay, sp_CapNhatTrangThaiDonHang) nhưng chạy trong
 * giao dịch của Spring: dòng sản phẩm được khóa (UPDLOCK) theo thứ tự mã tăng dần để tránh
 * bán vượt tồn kho và tránh deadlock.
 */
@Service
public class OrderService {
    private static final int STAFF_LIST_LIMIT = 300;

    private final HoaDonRepository hoaDonRepo;
    private final ChiTietHoaDonRepository cthdRepo;
    private final GioHangRepository gioHangRepo;
    private final SanPhamRepository sanPhamRepo;
    private final NguoiDungRepository nguoiDungRepo;

    public OrderService(HoaDonRepository hoaDonRepo, ChiTietHoaDonRepository cthdRepo, GioHangRepository gioHangRepo,
                        SanPhamRepository sanPhamRepo, NguoiDungRepository nguoiDungRepo) {
        this.hoaDonRepo = hoaDonRepo;
        this.cthdRepo = cthdRepo;
        this.gioHangRepo = gioHangRepo;
        this.sanPhamRepo = sanPhamRepo;
        this.nguoiDungRepo = nguoiDungRepo;
    }

    // ================= Khách hàng =================

    /** Đặt hàng online từ giỏ hàng. */
    @Transactional
    public OrderDto checkout(Integer userId, CheckoutRequest r) {
        List<GioHang> cart = new ArrayList<>(gioHangRepo.findByMaNguoiDung(userId));
        if (cart.isEmpty()) throw ApiException.bad("Giỏ hàng đang trống.");
        cart.sort(Comparator.comparing(g -> g.maSanPham));

        // 1) khóa + kiểm tra tồn kho
        Map<Integer, SanPham> products = new TreeMap<>();
        for (GioHang g : cart) {
            SanPham s = lockProduct(g.maSanPham);
            checkSellable(s, g.soLuong);
            products.put(s.maSanPham, s);
        }

        // 2) tạo đơn
        HoaDon h = new HoaDon();
        h.maNguoiDung = userId;
        h.loaiHoaDon = Status.ONLINE;
        h.trangThai = Status.CHO_DUYET;
        h.tongTien = 0L;
        h.tenNguoiNhan = r.tenNguoiNhan().trim();
        h.soDienThoaiNhan = r.soDienThoaiNhan().trim();
        h.diaChiGiao = r.diaChiGiao().trim();
        h.ghiChu = Util.clean(r.ghiChu());
        hoaDonRepo.save(h);

        // 3) chi tiết + trừ tồn
        long total = 0;
        for (GioHang g : cart) {
            SanPham s = products.get(g.maSanPham);
            ChiTietHoaDon c = new ChiTietHoaDon();
            c.maHoaDon = h.maHoaDon;
            c.maSanPham = s.maSanPham;
            c.soLuong = g.soLuong;
            c.donGia = s.giaBan;                     // chốt đơn giá tại thời điểm mua
            cthdRepo.save(c);
            s.soLuongTon -= g.soLuong;
            total += s.giaBan * g.soLuong;
        }
        h.tongTien = total;

        // 4) xóa giỏ hàng
        gioHangRepo.xoaTheoNguoiDung(userId);
        return toDtos(List.of(h)).get(0);
    }

    @Transactional(readOnly = true)
    public List<OrderDto> myOrders(Integer userId) {
        return toDtos(hoaDonRepo.findByMaNguoiDungOrderByNgayLapDescMaHoaDonDesc(userId));
    }

    @Transactional(readOnly = true)
    public OrderDto myOrder(Integer userId, Integer id) {
        HoaDon h = hoaDonRepo.findById(id).orElse(null);
        if (h == null || !userId.equals(h.maNguoiDung)) throw ApiException.notFound("Không tìm thấy đơn hàng.");
        return toDtos(List.of(h)).get(0);
    }

    // ================= Nhân viên =================

    @Transactional(readOnly = true)
    public List<OrderDto> staffList(String loai, String trangThai) {
        if (loai != null && !loai.isBlank() && !Status.ONLINE.equals(loai) && !Status.TAI_QUAY.equals(loai)) {
            throw ApiException.bad("Loại hóa đơn không hợp lệ.");
        }
        if (trangThai != null && !trangThai.isBlank() && !Status.HOA_DON_ALL.contains(trangThai)) {
            throw ApiException.bad("Trạng thái không hợp lệ.");
        }
        Specification<HoaDon> spec = (root, q, cb) -> {
            List<Predicate> ps = new ArrayList<>();
            if (loai != null && !loai.isBlank()) ps.add(cb.equal(root.get("loaiHoaDon"), loai));
            if (trangThai != null && !trangThai.isBlank()) ps.add(cb.equal(root.get("trangThai"), trangThai));
            return cb.and(ps.toArray(new Predicate[0]));
        };
        Sort sort = Sort.by(Sort.Direction.DESC, "ngayLap", "maHoaDon");
        return toDtos(hoaDonRepo.findAll(spec, PageRequest.of(0, STAFF_LIST_LIMIT, sort)).getContent());
    }

    @Transactional(readOnly = true)
    public OrderDto staffGet(Integer id) {
        HoaDon h = hoaDonRepo.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy hóa đơn."));
        return toDtos(List.of(h)).get(0);
    }

    /** Chờ duyệt → Đang giao → Đã giao ; Chờ duyệt → Đã hủy (hoàn lại tồn kho). */
    @Transactional
    public OrderDto updateStatus(Integer staffId, Integer id, String newStatus) {
        HoaDon h = hoaDonRepo.findByIdForUpdate(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy hóa đơn."));
        if (!Status.ONLINE.equals(h.loaiHoaDon)) {
            throw ApiException.bad("Chỉ đơn hàng online mới được cập nhật trạng thái.");
        }
        boolean ok = (Status.CHO_DUYET.equals(h.trangThai)
                && (Status.DANG_GIAO.equals(newStatus) || Status.DA_HUY.equals(newStatus)))
                || (Status.DANG_GIAO.equals(h.trangThai) && Status.DA_GIAO.equals(newStatus));
        if (!ok) {
            throw ApiException.bad("Không thể chuyển đơn từ \"" + h.trangThai + "\" sang \"" + newStatus + "\".");
        }
        if (Status.DA_HUY.equals(newStatus)) {
            List<ChiTietHoaDon> lines = new ArrayList<>(cthdRepo.findByMaHoaDon(id));
            lines.sort(Comparator.comparing(c -> c.maSanPham));
            for (ChiTietHoaDon c : lines) {
                SanPham s = lockProduct(c.maSanPham);
                s.soLuongTon += c.soLuong;           // hoàn lại tồn kho
            }
        }
        h.trangThai = newStatus;
        h.maNhanVien = staffId;
        h.ngayCapNhat = LocalDateTime.now();
        return toDtos(List.of(h)).get(0);
    }

    /** Lập hóa đơn bán trực tiếp tại quầy: hoàn tất ngay (Đã giao) và trừ tồn kho. */
    @Transactional
    public OrderDto counterSale(Integer staffId, CounterSaleRequest r) {
        if (r.maKhachHang() != null) {
            NguoiDung kh = nguoiDungRepo.findById(r.maKhachHang()).orElse(null);
            if (kh == null || !Status.CUSTOMER.equals(kh.vaiTro) || !Boolean.TRUE.equals(kh.trangThai)) {
                throw ApiException.bad("Khách hàng không hợp lệ.");
            }
        }
        Map<Integer, Integer> lines = new TreeMap<>();       // gộp dòng trùng, khóa theo mã tăng dần
        for (LineRequest l : r.items()) lines.merge(l.maSanPham(), l.soLuong(), Integer::sum);

        Map<Integer, SanPham> products = new TreeMap<>();
        for (Map.Entry<Integer, Integer> e : lines.entrySet()) {
            SanPham s = sanPhamRepo.findByIdForUpdate(e.getKey())
                    .orElseThrow(() -> ApiException.bad("Sản phẩm mã " + e.getKey() + " không tồn tại."));
            checkSellable(s, e.getValue());
            products.put(s.maSanPham, s);
        }

        HoaDon h = new HoaDon();
        h.maNguoiDung = r.maKhachHang();
        h.maNhanVien = staffId;
        h.loaiHoaDon = Status.TAI_QUAY;
        h.trangThai = Status.DA_GIAO;
        h.tongTien = 0L;
        h.ngayCapNhat = LocalDateTime.now();
        hoaDonRepo.save(h);

        long total = 0;
        for (Map.Entry<Integer, Integer> e : lines.entrySet()) {
            SanPham s = products.get(e.getKey());
            ChiTietHoaDon c = new ChiTietHoaDon();
            c.maHoaDon = h.maHoaDon;
            c.maSanPham = s.maSanPham;
            c.soLuong = e.getValue();
            c.donGia = s.giaBan;
            cthdRepo.save(c);
            s.soLuongTon -= e.getValue();
            total += s.giaBan * e.getValue();
        }
        h.tongTien = total;
        return toDtos(List.of(h)).get(0);
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> customers(String q) {
        String kw = Util.clean(q) == null ? null : q.trim().toLowerCase();
        return nguoiDungRepo.findByVaiTroAndTrangThaiTrue(Status.CUSTOMER).stream()
                .filter(u -> kw == null
                        || u.hoTen.toLowerCase().contains(kw)
                        || u.tenDangNhap.toLowerCase().contains(kw)
                        || (u.soDienThoai != null && u.soDienThoai.contains(kw)))
                .sorted(Comparator.comparing(u -> u.hoTen))
                .limit(50)
                .map(u -> Map.<String, Object>of("maNguoiDung", u.maNguoiDung, "hoTen", u.hoTen,
                        "soDienThoai", u.soDienThoai == null ? "" : u.soDienThoai))
                .toList();
    }

    // ================= nội bộ =================

    private SanPham lockProduct(Integer id) {
        return sanPhamRepo.findByIdForUpdate(id)
                .orElseThrow(() -> ApiException.conflict("Sản phẩm mã " + id + " không còn tồn tại."));
    }

    private void checkSellable(SanPham s, int qty) {
        if (!Boolean.TRUE.equals(s.trangThai)) {
            throw ApiException.conflict("Sản phẩm \"" + s.tenSanPham + "\" đã ngừng bán.");
        }
        if (s.soLuongTon <= 0) throw ApiException.conflict("Sản phẩm \"" + s.tenSanPham + "\" đã hết hàng.");
        if (s.soLuongTon < qty) {
            throw ApiException.conflict("Sản phẩm \"" + s.tenSanPham + "\" chỉ còn " + s.soLuongTon + " sản phẩm.");
        }
    }

    /** Chuyển danh sách hóa đơn sang DTO, nạp chi tiết / tên sản phẩm / tên người dùng theo lô. */
    private List<OrderDto> toDtos(List<HoaDon> orders) {
        if (orders.isEmpty()) return List.of();

        Map<Integer, List<ChiTietHoaDon>> details = cthdRepo
                .findByMaHoaDonIn(orders.stream().map(h -> h.maHoaDon).toList())
                .stream().collect(Collectors.groupingBy(c -> c.maHoaDon));

        Set<Integer> productIds = details.values().stream().flatMap(List::stream)
                .map(c -> c.maSanPham).collect(Collectors.toSet());
        Map<Integer, String> productNames = sanPhamRepo.findAllById(productIds).stream()
                .collect(Collectors.toMap(s -> s.maSanPham, s -> s.tenSanPham));

        Set<Integer> userIds = new HashSet<>();
        for (HoaDon h : orders) {
            if (h.maNguoiDung != null) userIds.add(h.maNguoiDung);
            if (h.maNhanVien != null) userIds.add(h.maNhanVien);
        }
        Map<Integer, String> userNames = nguoiDungRepo.findAllById(userIds).stream()
                .collect(Collectors.toMap(u -> u.maNguoiDung, u -> u.hoTen));

        return orders.stream().map(h -> {
            List<OrderItemDto> items = details.getOrDefault(h.maHoaDon, List.of()).stream()
                    .sorted(Comparator.comparing(c -> c.maSanPham))
                    .map(c -> new OrderItemDto(c.maSanPham, productNames.getOrDefault(c.maSanPham, "(đã xóa)"),
                            c.soLuong, c.donGia, c.donGia * c.soLuong))
                    .toList();
            String khach = h.maNguoiDung == null ? "Khách vãng lai" : userNames.get(h.maNguoiDung);
            String nv = h.maNhanVien == null ? null : userNames.get(h.maNhanVien);
            return new OrderDto(h.maHoaDon, h.maNguoiDung, khach, h.maNhanVien, nv, h.ngayLap, h.tongTien,
                    h.trangThai, h.loaiHoaDon, h.tenNguoiNhan, h.soDienThoaiNhan, h.diaChiGiao, h.ghiChu, items);
        }).toList();
    }
}
