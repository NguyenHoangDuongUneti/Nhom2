package com.phoneshop.controller;

import com.phoneshop.dto.Dtos.*;
import com.phoneshop.security.AuthUser;
import com.phoneshop.service.OrderService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

/** Nhân viên bán hàng (Staff) và Admin: xử lý đơn online, lập hóa đơn tại quầy. */
@RestController
@RequestMapping("/api/staff")
public class StaffController {
    private final OrderService orders;

    public StaffController(OrderService orders) {
        this.orders = orders;
    }

    /** loai: Online | TaiQuay ; trangThai: Chờ duyệt | Đang giao | Đã giao | Đã hủy (đều tùy chọn) */
    @GetMapping("/orders")
    public List<OrderDto> list(@RequestParam(required = false) String loai,
                               @RequestParam(required = false) String trangThai) {
        return orders.staffList(loai, trangThai);
    }

    @GetMapping("/orders/{id}")
    public OrderDto get(@PathVariable Integer id) {
        return orders.staffGet(id);
    }

    @PutMapping("/orders/{id}/status")
    public OrderDto updateStatus(@AuthenticationPrincipal AuthUser me, @PathVariable Integer id,
                                 @Valid @RequestBody StatusRequest r) {
        return orders.updateStatus(me.id(), id, r.trangThai());
    }

    @PostMapping("/orders/counter")
    @ResponseStatus(HttpStatus.CREATED)
    public OrderDto counterSale(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody CounterSaleRequest r) {
        return orders.counterSale(me.id(), r);
    }

    @GetMapping("/customers")
    public List<Map<String, Object>> customers(@RequestParam(required = false) String q) {
        return orders.customers(q);
    }
}
