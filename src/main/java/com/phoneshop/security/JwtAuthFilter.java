package com.phoneshop.security;

import com.phoneshop.entity.NguoiDung;
import com.phoneshop.repository.NguoiDungRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Đọc "Authorization: Bearer ...", kiểm tra JWT và nạp lại người dùng từ CSDL
 * để quyền / trạng thái khóa tài khoản luôn là dữ liệu mới nhất.
 */
@Component
public class JwtAuthFilter extends OncePerRequestFilter {
    private final JwtService jwtService;
    private final NguoiDungRepository nguoiDungRepository;

    public JwtAuthFilter(JwtService jwtService, NguoiDungRepository nguoiDungRepository) {
        this.jwtService = jwtService;
        this.nguoiDungRepository = nguoiDungRepository;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")
                && SecurityContextHolder.getContext().getAuthentication() == null) {
            Integer userId = jwtService.parseUserId(header.substring(7).trim());
            if (userId != null) {
                NguoiDung u = nguoiDungRepository.findById(userId).orElse(null);
                if (u != null && Boolean.TRUE.equals(u.trangThai)) {
                    AuthUser principal = new AuthUser(u.maNguoiDung, u.tenDangNhap, u.vaiTro);
                    var auth = new UsernamePasswordAuthenticationToken(
                            principal, null, List.of(new SimpleGrantedAuthority("ROLE_" + u.vaiTro.toUpperCase())));
                    SecurityContextHolder.getContext().setAuthentication(auth);
                }
            }
        }
        chain.doFilter(request, response);
    }
}
