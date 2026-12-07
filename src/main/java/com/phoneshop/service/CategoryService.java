package com.phoneshop.service;

import com.phoneshop.common.ApiException;
import com.phoneshop.dto.Dtos.CategoryDto;
import com.phoneshop.dto.Dtos.CategoryRequest;
import com.phoneshop.entity.DanhMuc;
import com.phoneshop.repository.DanhMucRepository;
import com.phoneshop.repository.SanPhamRepository;
import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CategoryService {
    private final DanhMucRepository repo;
    private final SanPhamRepository sanPhamRepo;

    public CategoryService(DanhMucRepository repo, SanPhamRepository sanPhamRepo) {
        this.repo = repo;
        this.sanPhamRepo = sanPhamRepo;
    }

    static CategoryDto toDto(DanhMuc d) {
        return new CategoryDto(d.maDanhMuc, d.tenDanhMuc, d.moTa);
    }

    @Transactional(readOnly = true)
    public List<CategoryDto> list() {
        return repo.findAll(Sort.by("tenDanhMuc")).stream().map(CategoryService::toDto).toList();
    }

    @Transactional
    public CategoryDto create(CategoryRequest r) {
        String ten = r.tenDanhMuc().trim();
        if (repo.existsByTenDanhMuc(ten)) throw ApiException.conflict("Tên danh mục đã tồn tại.");
        DanhMuc d = new DanhMuc();
        d.tenDanhMuc = ten;
        d.moTa = Util.clean(r.moTa());
        return toDto(repo.save(d));
    }

    @Transactional
    public CategoryDto update(Integer id, CategoryRequest r) {
        DanhMuc d = repo.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy danh mục."));
        String ten = r.tenDanhMuc().trim();
        if (repo.existsByTenDanhMucAndMaDanhMucNot(ten, id)) throw ApiException.conflict("Tên danh mục đã tồn tại.");
        d.tenDanhMuc = ten;
        d.moTa = Util.clean(r.moTa());
        return toDto(d);
    }

    @Transactional
    public void delete(Integer id) {
        DanhMuc d = repo.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy danh mục."));
        if (sanPhamRepo.demTheoDanhMuc(id) > 0) {
            throw ApiException.conflict("Danh mục đang có sản phẩm, hãy chuyển hoặc xóa sản phẩm trước.");
        }
        repo.delete(d);
    }
}
