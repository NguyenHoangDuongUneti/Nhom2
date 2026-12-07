package com.phoneshop.service;

import com.phoneshop.common.ApiException;
import com.phoneshop.dto.Dtos.AdminUserCreate;
import com.phoneshop.dto.Dtos.AdminUserUpdate;
import com.phoneshop.dto.Dtos.UserDto;
import com.phoneshop.entity.NguoiDung;
import com.phoneshop.repository.NguoiDungRepository;
import java.util.Comparator;
import java.util.List;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Quản lý tài khoản và phân quyền (Admin / Staff / Customer). */
@Service
public class UserAdminService {
    private final NguoiDungRepository repo;
    private final PasswordEncoder encoder;

    public UserAdminService(NguoiDungRepository repo, PasswordEncoder encoder) {
        this.repo = repo;
        this.encoder = encoder;
    }

    @Transactional(readOnly = true)
    public List<UserDto> list(String role) {
        return repo.findAll().stream()
                .filter(u -> role == null || role.isBlank() || role.equals(u.vaiTro))
                .sorted(Comparator.comparing((NguoiDung u) -> u.vaiTro).thenComparing(u -> u.tenDangNhap))
                .map(UserDto::of).toList();
    }

    @Transactional
    public UserDto create(AdminUserCreate r) {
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
        u.vaiTro = r.vaiTro();
        u.trangThai = true;
        return UserDto.of(repo.save(u));
    }

    @Transactional
    public UserDto update(Integer currentAdminId, Integer id, AdminUserUpdate r) {
        NguoiDung u = repo.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy người dùng."));
        String email = r.email().trim();
        if (repo.existsByEmailAndMaNguoiDungNot(email, id)) throw ApiException.conflict("Email đã được sử dụng.");

        boolean newActive = r.trangThai() == null ? Boolean.TRUE.equals(u.trangThai) : r.trangThai();
        if (id.equals(currentAdminId) && (!r.vaiTro().equals(u.vaiTro) || !newActive)) {
            // tránh admin tự khóa / tự hạ quyền chính mình rồi không còn ai quản trị
            throw ApiException.bad("Bạn không thể tự đổi vai trò hoặc khóa chính tài khoản của mình.");
        }
        u.hoTen = r.hoTen().trim();
        u.email = email;
        u.soDienThoai = Util.clean(r.soDienThoai());
        u.vaiTro = r.vaiTro();
        u.trangThai = newActive;
        if (Util.clean(r.matKhauMoi()) != null) u.matKhau = encoder.encode(r.matKhauMoi());
        return UserDto.of(u);
    }
}
