package com.phoneshop.controller;

import com.phoneshop.dto.Dtos.CategoryDto;
import com.phoneshop.dto.Dtos.ProductDto;
import com.phoneshop.service.CategoryService;
import com.phoneshop.service.ProductService;
import java.util.List;
import org.springframework.web.bind.annotation.*;

/** API công khai (khách vãng lai): xem, tìm kiếm, lọc sản phẩm. */
@RestController
@RequestMapping("/api")
public class CatalogController {
    private final ProductService products;
    private final CategoryService categories;

    public CatalogController(ProductService products, CategoryService categories) {
        this.products = products;
        this.categories = categories;
    }

    @GetMapping("/categories")
    public List<CategoryDto> categories() {
        return categories.list();
    }

    /** sort: newest (mặc định) | price_asc | price_desc | name */
    @GetMapping("/products")
    public List<ProductDto> products(@RequestParam(required = false) String q,
                                     @RequestParam(required = false) Integer categoryId,
                                     @RequestParam(required = false) Long minPrice,
                                     @RequestParam(required = false) Long maxPrice,
                                     @RequestParam(required = false) String sort) {
        return products.search(q, categoryId, minPrice, maxPrice, sort);
    }

    @GetMapping("/products/{id}")
    public ProductDto product(@PathVariable Integer id) {
        return products.getPublic(id);
    }
}
