package com.phoneshop.controller;

import com.phoneshop.dto.Dtos.*;
import com.phoneshop.security.AuthUser;
import com.phoneshop.service.CartService;
import com.phoneshop.service.OrderService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

/** Giỏ hàng, đặt hàng và lịch sử mua hàng của khách (chỉ vai trò Customer). */
@RestController
@RequestMapping("/api")
public class CustomerController {
    private final CartService cart;
    private final OrderService orders;

    public CustomerController(CartService cart, OrderService orders) {
        this.cart = cart;
        this.orders = orders;
    }

    @GetMapping("/cart")
    public CartDto cart(@AuthenticationPrincipal AuthUser me) {
        return cart.get(me.id());
    }

    @PostMapping("/cart/items")
    public CartDto addToCart(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody CartAddRequest r) {
        return cart.add(me.id(), r);
    }

    @PutMapping("/cart/items/{productId}")
    public CartDto updateCart(@AuthenticationPrincipal AuthUser me, @PathVariable Integer productId,
                              @Valid @RequestBody CartUpdateRequest r) {
        return cart.update(me.id(), productId, r);
    }

    @DeleteMapping("/cart/items/{productId}")
    public CartDto removeFromCart(@AuthenticationPrincipal AuthUser me, @PathVariable Integer productId) {
        return cart.remove(me.id(), productId);
    }

    @DeleteMapping("/cart")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void clearCart(@AuthenticationPrincipal AuthUser me) {
        cart.clear(me.id());
    }

    @PostMapping("/orders")
    @ResponseStatus(HttpStatus.CREATED)
    public OrderDto checkout(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody CheckoutRequest r) {
        return orders.checkout(me.id(), r);
    }

    @GetMapping("/orders")
    public List<OrderDto> myOrders(@AuthenticationPrincipal AuthUser me) {
        return orders.myOrders(me.id());
    }

    @GetMapping("/orders/{id}")
    public OrderDto myOrder(@AuthenticationPrincipal AuthUser me, @PathVariable Integer id) {
        return orders.myOrder(me.id(), id);
    }
}
