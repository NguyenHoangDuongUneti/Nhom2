package com.phoneshop.service;

import com.phoneshop.common.ApiException;
import com.phoneshop.common.Status;
import com.phoneshop.dto.Dtos.*;
import com.phoneshop.entity.NguoiDung;
import com.phoneshop.repository.NguoiDungRepository;
import com.phoneshop.security.JwtService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {
    private final NguoiDungRepository repo;
    private final PasswordEncoder encoder;
    private final JwtService jwt;

    public AuthService(NguoiDungRepository repo, PasswordEncoder encoder, JwtService jwt) {
        this.repo = repo;
        this.encoder = encoder;
        this.jwt = jwt;
    }

    @Transactional
    public AuthResponse register(RegisterRequest r) {
        String username = r.tenDangNhap().trim();
        String email = r.email().trim();
        if (repo.existsByTenDangNhap(username)) throw ApiException.conflict("Tên đăng nhập đã tồn tại.");
        if (repo.existsByEmail(email)) throw ApiException.conflict("Email đã được sử dụng.");

        NguoiDung u = new NguoiDung();
        u.tenDangNhap = username;
        u.matKhau = encoder.encode(r.matKhau());
        u.hoTen = r.hoTen().trim();
        u.email = email;
        u.soDienThoai = Util.clean(r.soDienThoai());
        u.diaChi = Util.clean(r.diaChi());
        u.vaiTro = Status.CUSTOMER;          // đăng ký công khai luôn là khách hàng
        u.trangThai = true;
        repo.save(u);
        return new AuthResponse(jwt.generate(u.maNguoiDung, u.tenDangNhap, u.vaiTro), UserDto.of(u));
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest r) {
        NguoiDung u = repo.findByTenDangNhap(r.tenDangNhap().trim()).orElse(null);
        // Cùng một thông báo cho "sai tên đăng nhập" và "sai mật khẩu" để không lộ tài khoản có tồn tại hay không.
        if (u == null || !encoder.matches(r.matKhau(), u.matKhau)) {
            throw ApiException.unauthorized("Tên đăng nhập hoặc mật khẩu không đúng.");
        }
        if (!Boolean.TRUE.equals(u.trangThai)) throw ApiException.forbidden("Tài khoản đã bị khóa.");
        return new AuthResponse(jwt.generate(u.maNguoiDung, u.tenDangNhap, u.vaiTro), UserDto.of(u));
    }

    @Transactional(readOnly = true)
    public UserDto me(Integer userId) {
        return UserDto.of(load(userId));
    }

    @Transactional
    public UserDto updateProfile(Integer userId, ProfileRequest r) {
        NguoiDung u = load(userId);
        String email = r.email().trim();
        if (repo.existsByEmailAndMaNguoiDungNot(email, userId)) throw ApiException.conflict("Email đã được sử dụng.");
        u.hoTen = r.hoTen().trim();
        u.email = email;
        u.soDienThoai = Util.clean(r.soDienThoai());
        u.diaChi = Util.clean(r.diaChi());
        return UserDto.of(u);
    }

    @Transactional
    public void changePassword(Integer userId, PasswordRequest r) {
        NguoiDung u = load(userId);
        if (!encoder.matches(r.matKhauCu(), u.matKhau)) throw ApiException.bad("Mật khẩu hiện tại không đúng.");
        u.matKhau = encoder.encode(r.matKhauMoi());
    }

    private NguoiDung load(Integer id) {
        return repo.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy người dùng."));
    }
}
