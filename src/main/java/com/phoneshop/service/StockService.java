package com.phoneshop.service;

import com.phoneshop.common.ApiException;
import com.phoneshop.common.Status;
import com.phoneshop.dto.Dtos.*;
import com.phoneshop.entity.ChiTietPhieuNhap;
import com.phoneshop.entity.NguoiDung;
import com.phoneshop.entity.NhaCungCap;
import com.phoneshop.entity.PhieuNhap;
import com.phoneshop.entity.SanPham;
import com.phoneshop.repository.ChiTietPhieuNhapRepository;
import com.phoneshop.repository.NguoiDungRepository;
import com.phoneshop.repository.NhaCungCapRepository;
import com.phoneshop.repository.PhieuNhapRepository;
import com.phoneshop.repository.SanPhamRepository;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Nhà cung cấp và quy trình nhập kho (khớp sp_XacNhanPhieuNhap). */
@Service
public class StockService {
    private final NhaCungCapRepository nccRepo;
    private final PhieuNhapRepository pnRepo;
    private final ChiTietPhieuNhapRepository ctpnRepo;
    private final SanPhamRepository sanPhamRepo;
    private final NguoiDungRepository nguoiDungRepo;

    public StockService(NhaCungCapRepository nccRepo, PhieuNhapRepository pnRepo, ChiTietPhieuNhapRepository ctpnRepo,
                        SanPhamRepository sanPhamRepo, NguoiDungRepository nguoiDungRepo) {
        this.nccRepo = nccRepo;
        this.pnRepo = pnRepo;
        this.ctpnRepo = ctpnRepo;
        this.sanPhamRepo = sanPhamRepo;
        this.nguoiDungRepo = nguoiDungRepo;
    }

    // ================= Nhà cung cấp =================
    private static SupplierDto toDto(NhaCungCap n) {
        return new SupplierDto(n.maNhaCungCap, n.tenNhaCungCap, n.diaChi, n.soDienThoai, n.email, n.trangThai);
    }

    @Transactional(readOnly = true)
    public List<SupplierDto> suppliers() {
        return nccRepo.findAll(Sort.by("tenNhaCungCap")).stream().map(StockService::toDto).toList();
    }

    @Transactional
    public SupplierDto createSupplier(SupplierRequest r) {
        String ten = r.tenNhaCungCap().trim();
        if (nccRepo.existsByTenNhaCungCap(ten)) throw ApiException.conflict("Tên nhà cung cấp đã tồn tại.");
        NhaCungCap n = new NhaCungCap();
        applySupplier(n, r, ten);
        return toDto(nccRepo.save(n));
    }

    @Transactional
    public SupplierDto updateSupplier(Integer id, SupplierRequest r) {
        NhaCungCap n = nccRepo.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy nhà cung cấp."));
        String ten = r.tenNhaCungCap().trim();
        if (nccRepo.existsByTenNhaCungCapAndMaNhaCungCapNot(ten, id)) {
            throw ApiException.conflict("Tên nhà cung cấp đã tồn tại.");
        }
        applySupplier(n, r, ten);
        return toDto(n);
    }

    @Transactional
    public void deleteSupplier(Integer id) {
        NhaCungCap n = nccRepo.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy nhà cung cấp."));
        if (pnRepo.existsByMaNhaCungCap(id)) {
            throw ApiException.conflict("Nhà cung cấp đã có phiếu nhập nên không thể xóa. Hãy chuyển sang ngừng hợp tác.");
        }
        nccRepo.delete(n);
    }

    private void applySupplier(NhaCungCap n, SupplierRequest r, String ten) {
        n.tenNhaCungCap = ten;
        n.diaChi = Util.clean(r.diaChi());
        n.soDienThoai = Util.clean(r.soDienThoai());
        n.email = Util.clean(r.email());
        n.trangThai = r.trangThai() == null ? Boolean.TRUE : r.trangThai();
    }

    // ================= Phiếu nhập =================

    @Transactional(readOnly = true)
    public List<ImportDto> imports() {
        return toDtos(pnRepo.findAllByOrderByNgayNhapDesc());
    }

    @Transactional(readOnly = true)
    public ImportDto getImport(Integer id) {
        PhieuNhap p = pnRepo.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy phiếu nhập."));
        return toDtos(List.of(p)).get(0);
    }

    /** Lập phiếu nhập (trạng thái Chờ xác nhận, CHƯA cộng tồn kho). */
    @Transactional
    public ImportDto createImport(Integer adminId, ImportRequest r) {
        NhaCungCap ncc = nccRepo.findById(r.maNhaCungCap())
                .orElseThrow(() -> ApiException.bad("Nhà cung cấp không tồn tại."));
        if (!Boolean.TRUE.equals(ncc.trangThai)) throw ApiException.bad("Nhà cung cấp đã ngừng hợp tác.");

        Set<Integer> seen = new HashSet<>();
        long total = 0;
        for (ImportLine l : r.items()) {
            if (!seen.add(l.maSanPham())) throw ApiException.bad("Một sản phẩm chỉ được xuất hiện một lần trong phiếu nhập.");
            if (!sanPhamRepo.existsById(l.maSanPham())) {
                throw ApiException.bad("Sản phẩm mã " + l.maSanPham() + " không tồn tại.");
            }
            total += l.donGiaNhap() * l.soLuong();
        }

        PhieuNhap p = new PhieuNhap();
        p.maNhaCungCap = r.maNhaCungCap();
        p.maNguoiDung = adminId;
        p.tongTien = total;
        p.trangThai = Status.PN_CHO;
        p.ghiChu = Util.clean(r.ghiChu());
        pnRepo.save(p);

        for (ImportLine l : r.items()) {
            ChiTietPhieuNhap c = new ChiTietPhieuNhap();
            c.maPhieuNhap = p.maPhieuNhap;
            c.maSanPham = l.maSanPham();
            c.soLuong = l.soLuong();
            c.donGiaNhap = l.donGiaNhap();
            ctpnRepo.save(c);
        }
        return toDtos(List.of(p)).get(0);
    }

    /** Xác nhận phiếu: cộng tồn kho và cập nhật giá nhập của sản phẩm. */
    @Transactional
    public ImportDto confirmImport(Integer id) {
        PhieuNhap p = pnRepo.findByIdForUpdate(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy phiếu nhập."));
        if (!Status.PN_CHO.equals(p.trangThai)) {
            throw ApiException.conflict("Phiếu nhập không ở trạng thái chờ xác nhận.");
        }
        List<ChiTietPhieuNhap> lines = new ArrayList<>(ctpnRepo.findByMaPhieuNhap(id));
        if (lines.isEmpty()) throw ApiException.bad("Phiếu nhập chưa có chi tiết.");
        lines.sort(Comparator.comparing(c -> c.maSanPham));

        long total = 0;
        for (ChiTietPhieuNhap c : lines) {
            SanPham s = sanPhamRepo.findByIdForUpdate(c.maSanPham)
                    .orElseThrow(() -> ApiException.conflict("Sản phẩm mã " + c.maSanPham + " không còn tồn tại."));
            s.soLuongTon += c.soLuong;
            s.giaNhap = c.donGiaNhap;
            total += c.donGiaNhap * c.soLuong;
        }
        p.tongTien = total;
        p.trangThai = Status.PN_XAC_NHAN;
        return toDtos(List.of(p)).get(0);
    }

    @Transactional
    public ImportDto cancelImport(Integer id) {
        PhieuNhap p = pnRepo.findByIdForUpdate(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy phiếu nhập."));
        if (!Status.PN_CHO.equals(p.trangThai)) {
            throw ApiException.conflict("Chỉ hủy được phiếu đang chờ xác nhận.");
        }
        p.trangThai = Status.PN_HUY;
        return toDtos(List.of(p)).get(0);
    }

    private List<ImportDto> toDtos(List<PhieuNhap> list) {
        if (list.isEmpty()) return List.of();
        Map<Integer, List<ChiTietPhieuNhap>> details = ctpnRepo
                .findByMaPhieuNhapIn(list.stream().map(p -> p.maPhieuNhap).toList())
                .stream().collect(Collectors.groupingBy(c -> c.maPhieuNhap));
        Set<Integer> productIds = details.values().stream().flatMap(List::stream)
                .map(c -> c.maSanPham).collect(Collectors.toSet());
        Map<Integer, String> productNames = sanPhamRepo.findAllById(productIds).stream()
                .collect(Collectors.toMap(s -> s.maSanPham, s -> s.tenSanPham));
        Map<Integer, String> suppliers = nccRepo
                .findAllById(list.stream().map(p -> p.maNhaCungCap).collect(Collectors.toSet())).stream()
                .collect(Collectors.toMap(n -> n.maNhaCungCap, n -> n.tenNhaCungCap));
        Map<Integer, String> users = nguoiDungRepo
                .findAllById(list.stream().map(p -> p.maNguoiDung).collect(Collectors.toSet())).stream()
                .collect(Collectors.toMap(u -> u.maNguoiDung, (NguoiDung u) -> u.hoTen));

        return list.stream().map(p -> {
            List<ImportItemDto> items = details.getOrDefault(p.maPhieuNhap, List.of()).stream()
                    .sorted(Comparator.comparing(c -> c.maSanPham))
                    .map(c -> new ImportItemDto(c.maSanPham, productNames.getOrDefault(c.maSanPham, "(đã xóa)"),
                            c.soLuong, c.donGiaNhap, c.donGiaNhap * c.soLuong))
                    .toList();
            return new ImportDto(p.maPhieuNhap, p.maNhaCungCap, suppliers.get(p.maNhaCungCap), p.maNguoiDung,
                    users.get(p.maNguoiDung), p.ngayNhap, p.tongTien, p.trangThai, p.ghiChu, items);
        }).toList();
    }
}
