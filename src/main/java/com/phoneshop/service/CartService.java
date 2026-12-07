package com.phoneshop.service;

import com.phoneshop.common.ApiException;
import com.phoneshop.dto.Dtos.*;
import com.phoneshop.entity.GioHang;
import com.phoneshop.entity.SanPham;
import com.phoneshop.repository.GioHangRepository;
import com.phoneshop.repository.SanPhamRepository;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CartService {
    private final GioHangRepository gioHangRepo;
    private final SanPhamRepository sanPhamRepo;

    public CartService(GioHangRepository gioHangRepo, SanPhamRepository sanPhamRepo) {
        this.gioHangRepo = gioHangRepo;
        this.sanPhamRepo = sanPhamRepo;
    }

    @Transactional(readOnly = true)
    public CartDto get(Integer userId) {
        List<GioHang> rows = gioHangRepo.findByMaNguoiDung(userId);
        Map<Integer, SanPham> products = sanPhamRepo
                .findAllById(rows.stream().map(g -> g.maSanPham).toList())
                .stream().collect(Collectors.toMap(s -> s.maSanPham, Function.identity()));

        List<CartItemDto> items = rows.stream()
                .filter(g -> products.containsKey(g.maSanPham))
                .sorted(Comparator.comparing(g -> g.maSanPham))
                .map(g -> {
                    SanPham s = products.get(g.maSanPham);
                    int ton = Boolean.TRUE.equals(s.trangThai) ? s.soLuongTon : 0;   // ngừng bán = coi như hết hàng
                    return new CartItemDto(s.maSanPham, s.tenSanPham, s.hinhAnh, s.giaBan, g.soLuong, ton,
                            s.giaBan * g.soLuong);
                }).toList();
        long total = items.stream().mapToLong(CartItemDto::thanhTien).sum();
        int qty = items.stream().mapToInt(CartItemDto::soLuong).sum();
        return new CartDto(items, total, qty);
    }

    @Transactional
    public CartDto add(Integer userId, CartAddRequest r) {
        SanPham s = activeProduct(r.maSanPham());
        GioHang g = gioHangRepo.findByMaNguoiDungAndMaSanPham(userId, r.maSanPham()).orElse(null);
        int newQty = (g == null ? 0 : g.soLuong) + r.soLuong();
        checkStock(s, newQty);
        if (g == null) {
            g = new GioHang();
            g.maNguoiDung = userId;
            g.maSanPham = r.maSanPham();
        }
        g.soLuong = newQty;
        gioHangRepo.save(g);
        return get(userId);
    }

    @Transactional
    public CartDto update(Integer userId, Integer productId, CartUpdateRequest r) {
        GioHang g = gioHangRepo.findByMaNguoiDungAndMaSanPham(userId, productId)
                .orElseThrow(() -> ApiException.notFound("Sản phẩm không có trong giỏ hàng."));
        checkStock(activeProduct(productId), r.soLuong());
        g.soLuong = r.soLuong();
        return get(userId);
    }

    @Transactional
    public CartDto remove(Integer userId, Integer productId) {
        gioHangRepo.findByMaNguoiDungAndMaSanPham(userId, productId).ifPresent(gioHangRepo::delete);
        return get(userId);
    }

    @Transactional
    public void clear(Integer userId) {
        gioHangRepo.xoaTheoNguoiDung(userId);
    }

    private SanPham activeProduct(Integer id) {
        SanPham s = sanPhamRepo.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy sản phẩm."));
        if (!Boolean.TRUE.equals(s.trangThai)) throw ApiException.bad("Sản phẩm đã ngừng bán.");
        return s;
    }

    private void checkStock(SanPham s, int qty) {
        if (s.soLuongTon <= 0) throw ApiException.conflict("Sản phẩm \"" + s.tenSanPham + "\" đã hết hàng.");
        if (qty > s.soLuongTon) {
            throw ApiException.conflict("Sản phẩm \"" + s.tenSanPham + "\" chỉ còn " + s.soLuongTon + " sản phẩm.");
        }
    }
}
