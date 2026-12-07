package com.phoneshop.controller;

import com.phoneshop.dto.Dtos.*;
import com.phoneshop.security.AuthUser;
import com.phoneshop.service.ReportService;
import com.phoneshop.service.StockService;
import com.phoneshop.service.UserAdminService;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

/** Admin: tài khoản & phân quyền, nhà cung cấp, nhập kho, báo cáo. */
@RestController
@RequestMapping("/api/admin")
public class AdminManageController {
    private final UserAdminService users;
    private final StockService stock;
    private final ReportService reports;

    public AdminManageController(UserAdminService users, StockService stock, ReportService reports) {
        this.users = users;
        this.stock = stock;
        this.reports = reports;
    }

    // ---- tài khoản ----
    @GetMapping("/users")
    public List<UserDto> users(@RequestParam(required = false) String role) {
        return users.list(role);
    }

    @PostMapping("/users")
    @ResponseStatus(HttpStatus.CREATED)
    public UserDto createUser(@Valid @RequestBody AdminUserCreate r) {
        return users.create(r);
    }

    @PutMapping("/users/{id}")
    public UserDto updateUser(@AuthenticationPrincipal AuthUser me, @PathVariable Integer id,
                              @Valid @RequestBody AdminUserUpdate r) {
        return users.update(me.id(), id, r);
    }

    // ---- nhà cung cấp ----
    @GetMapping("/suppliers")
    public List<SupplierDto> suppliers() {
        return stock.suppliers();
    }

    @PostMapping("/suppliers")
    @ResponseStatus(HttpStatus.CREATED)
    public SupplierDto createSupplier(@Valid @RequestBody SupplierRequest r) {
        return stock.createSupplier(r);
    }

    @PutMapping("/suppliers/{id}")
    public SupplierDto updateSupplier(@PathVariable Integer id, @Valid @RequestBody SupplierRequest r) {
        return stock.updateSupplier(id, r);
    }

    @DeleteMapping("/suppliers/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteSupplier(@PathVariable Integer id) {
        stock.deleteSupplier(id);
    }

    // ---- phiếu nhập ----
    @GetMapping("/imports")
    public List<ImportDto> imports() {
        return stock.imports();
    }

    @GetMapping("/imports/{id}")
    public ImportDto getImport(@PathVariable Integer id) {
        return stock.getImport(id);
    }

    @PostMapping("/imports")
    @ResponseStatus(HttpStatus.CREATED)
    public ImportDto createImport(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody ImportRequest r) {
        return stock.createImport(me.id(), r);
    }

    @PutMapping("/imports/{id}/confirm")
    public ImportDto confirmImport(@PathVariable Integer id) {
        return stock.confirmImport(id);
    }

    @PutMapping("/imports/{id}/cancel")
    public ImportDto cancelImport(@PathVariable Integer id) {
        return stock.cancelImport(id);
    }

    // ---- báo cáo ----
    @GetMapping("/reports/revenue")
    public ReportService.RevenueReport revenue(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return reports.revenue(from, to);
    }

    @GetMapping("/reports/inventory")
    public ReportService.InventoryReport inventory() {
        return reports.inventory();
    }
}
