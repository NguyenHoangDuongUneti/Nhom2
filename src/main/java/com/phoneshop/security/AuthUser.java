package com.phoneshop.security;

/** Thông tin người dùng đang đăng nhập, lấy được trong controller bằng @AuthenticationPrincipal. */
public record AuthUser(Integer id, String username, String role) {}
