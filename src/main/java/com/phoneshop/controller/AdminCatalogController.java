package com.phoneshop.controller;

import com.phoneshop.dto.Dtos.*;
import com.phoneshop.service.CategoryService;
import com.phoneshop.service.ProductService;
import com.phoneshop.service.UploadService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

/** Admin: quản lý danh mục, sản phẩm (giá, ảnh, thông số) và tải ảnh lên. */
@RestController
@RequestMapping("/api/admin")
public class AdminCatalogController {
    private final CategoryService categories;
    private final ProductService products;
    private final UploadService uploads;

    public AdminCatalogController(CategoryService categories, ProductService products, UploadService uploads) {
        this.categories = categories;
        this.products = products;
        this.uploads = uploads;
    }

    // ---- danh mục ----
    @GetMapping("/categories")
    public List<CategoryDto> categories() {
        return categories.list();
    }

    @PostMapping("/categories")
    @ResponseStatus(HttpStatus.CREATED)
    public CategoryDto createCategory(@Valid @RequestBody CategoryRequest r) {
        return categories.create(r);
    }

    @PutMapping("/categories/{id}")
    public CategoryDto updateCategory(@PathVariable Integer id, @Valid @RequestBody CategoryRequest r) {
        return categories.update(id, r);
    }

    @DeleteMapping("/categories/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteCategory(@PathVariable Integer id) {
        categories.delete(id);
    }

    // ---- sản phẩm (có giá nhập, gồm cả sản phẩm ngừng bán) ----
    @GetMapping("/products")
    public List<ProductDto> products(@RequestParam(required = false) String q,
                                     @RequestParam(required = false) Integer categoryId) {
        return products.adminList(q, categoryId);
    }

    @GetMapping("/products/{id}")
    public ProductDto product(@PathVariable Integer id) {
        return products.adminGet(id);
    }

    @PostMapping("/products")
    @ResponseStatus(HttpStatus.CREATED)
    public ProductDto createProduct(@Valid @RequestBody ProductRequest r) {
        return products.create(r);
    }

    @PutMapping("/products/{id}")
    public ProductDto updateProduct(@PathVariable Integer id, @Valid @RequestBody ProductRequest r) {
        return products.update(id, r);
    }

    @DeleteMapping("/products/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteProduct(@PathVariable Integer id) {
        products.delete(id);
    }

    // ---- upload ảnh ----
    @PostMapping(value = "/uploads", consumes = "multipart/form-data")
    public Map<String, String> upload(@RequestParam("file") MultipartFile file) {
        return Map.of("url", uploads.save(file));
    }
}
