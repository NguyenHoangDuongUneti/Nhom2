package com.phoneshop.service;

import com.phoneshop.common.ApiException;
import com.phoneshop.dto.Dtos.ProductDto;
import com.phoneshop.dto.Dtos.ProductRequest;
import com.phoneshop.entity.DanhMuc;
import com.phoneshop.entity.SanPham;
import com.phoneshop.repository.ChiTietHoaDonRepository;
import com.phoneshop.repository.ChiTietPhieuNhapRepository;
import com.phoneshop.repository.DanhMucRepository;
import com.phoneshop.repository.GioHangRepository;
import com.phoneshop.repository.SanPhamRepository;
import jakarta.persistence.criteria.Predicate;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProductService {
    private final SanPhamRepository repo;
    private final DanhMucRepository danhMucRepo;
    private final GioHangRepository gioHangRepo;
    private final ChiTietHoaDonRepository cthdRepo;
    private final ChiTietPhieuNhapRepository ctpnRepo;

    public ProductService(SanPhamRepository repo, DanhMucRepository danhMucRepo, GioHangRepository gioHangRepo,
                          ChiTietHoaDonRepository cthdRepo, ChiTietPhieuNhapRepository ctpnRepo) {
        this.repo = repo;
        this.danhMucRepo = danhMucRepo;
        this.gioHangRepo = gioHangRepo;
        this.cthdRepo = cthdRepo;
        this.ctpnRepo = ctpnRepo;
    }

    /** withCost=false: giá nhập bị bỏ (null) để API công khai không lộ giá vốn. */
    static ProductDto toDto(SanPham s, boolean withCost) {
        return new ProductDto(s.maSanPham, s.tenSanPham, s.giaBan, withCost ? s.giaNhap : null, s.soLuongTon,
                s.hinhAnh, s.moTa, s.thongSoKyThuat, s.danhMuc.maDanhMuc, s.danhMuc.tenDanhMuc, s.trangThai);
    }

    // ---------- Công khai ----------
    @Transactional(readOnly = true)
    public List<ProductDto> search(String q, Integer categoryId, Long minPrice, Long maxPrice, String sort) {
        return find(q, categoryId, minPrice, maxPrice, sort, false);
    }

    @Transactional(readOnly = true)
    public ProductDto getPublic(Integer id) {
        SanPham s = repo.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy sản phẩm."));
        if (!Boolean.TRUE.equals(s.trangThai)) throw ApiException.notFound("Sản phẩm không còn được bán.");
        return toDto(s, false);
    }

    // ---------- Quản trị ----------
    @Transactional(readOnly = true)
    public List<ProductDto> adminList(String q, Integer categoryId) {
        return find(q, categoryId, null, null, "newest", true);
    }

    @Transactional(readOnly = true)
    public ProductDto adminGet(Integer id) {
        return toDto(load(id), true);
    }

    @Transactional
    public ProductDto create(ProductRequest r) {
        SanPham s = new SanPham();
        s.soLuongTon = 0;                       // tồn kho chỉ thay đổi qua phiếu nhập / bán hàng
        apply(s, r);
        return toDto(repo.save(s), true);
    }

    @Transactional
    public ProductDto update(Integer id, ProductRequest r) {
        SanPham s = load(id);
        apply(s, r);
        return toDto(s, true);
    }

    @Transactional
    public void delete(Integer id) {
        SanPham s = load(id);
        if (cthdRepo.existsByMaSanPham(id) || ctpnRepo.existsByMaSanPham(id)) {
            throw ApiException.conflict("Sản phẩm đã phát sinh giao dịch nên không thể xóa. Hãy chuyển sang trạng thái ngừng bán.");
        }
        gioHangRepo.xoaTheoSanPham(id);
        repo.delete(s);
    }

    // ---------- nội bộ ----------
    private SanPham load(Integer id) {
        return repo.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy sản phẩm."));
    }

    private void apply(SanPham s, ProductRequest r) {
        DanhMuc dm = danhMucRepo.findById(r.maDanhMuc())
                .orElseThrow(() -> ApiException.bad("Danh mục không tồn tại."));
        s.tenSanPham = r.tenSanPham().trim();
        s.giaBan = r.giaBan();
        if (r.giaNhap() != null) s.giaNhap = r.giaNhap();
        else if (s.giaNhap == null) s.giaNhap = 0L;
        s.hinhAnh = Util.clean(r.hinhAnh());
        s.moTa = Util.clean(r.moTa());
        s.thongSoKyThuat = Util.clean(r.thongSoKyThuat());
        s.danhMuc = dm;
        s.trangThai = r.trangThai() == null ? Boolean.TRUE : r.trangThai();
    }

    private List<ProductDto> find(String q, Integer categoryId, Long minPrice, Long maxPrice, String sort,
                                  boolean admin) {
        Specification<SanPham> spec = (root, query, cb) -> {
            List<Predicate> ps = new ArrayList<>();
            if (!admin) ps.add(cb.isTrue(root.get("trangThai")));
            String kw = Util.clean(q);
            if (kw != null) {
                String esc = kw.toLowerCase().replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
                ps.add(cb.like(cb.lower(root.get("tenSanPham")), "%" + esc + "%", '\\'));
            }
            if (categoryId != null) ps.add(cb.equal(root.get("danhMuc").get("maDanhMuc"), categoryId));
            if (minPrice != null) ps.add(cb.greaterThanOrEqualTo(root.<Long>get("giaBan"), minPrice));
            if (maxPrice != null) ps.add(cb.lessThanOrEqualTo(root.<Long>get("giaBan"), maxPrice));
            return cb.and(ps.toArray(new Predicate[0]));
        };
        Sort order = switch (sort == null ? "" : sort) {
            case "price_asc" -> Sort.by("giaBan").ascending().and(Sort.by("maSanPham"));
            case "price_desc" -> Sort.by("giaBan").descending().and(Sort.by("maSanPham"));
            case "name" -> Sort.by("tenSanPham").ascending();
            default -> Sort.by("maSanPham").descending();     // mới nhất
        };
        return repo.findAll(spec, order).stream().map(s -> toDto(s, admin)).toList();
    }
}
