package com.phoneshop.config;

import com.phoneshop.entity.NguoiDung;
import com.phoneshop.repository.NguoiDungRepository;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * File SQL mẫu để mật khẩu dạng chuỗi giữ chỗ "HASH_PLACEHOLDER_...".
 * Khi khởi động, thay chúng bằng mật khẩu BCrypt mặc định dưới đây để có thể đăng nhập ngay.
 * ĐỔI MẬT KHẨU các tài khoản này trước khi đưa vào sử dụng thật.
 */
@Component
public class DataInitializer implements CommandLineRunner {
    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private static final Map<String, String> DEFAULT_PASSWORDS = Map.of(
            "admin", "Admin@123",
            "nhanvien1", "Staff@123",
            "khach1", "Khach@123",
            "khach2", "Khach@123");

    private final NguoiDungRepository repo;
    private final PasswordEncoder encoder;

    public DataInitializer(NguoiDungRepository repo, PasswordEncoder encoder) {
        this.repo = repo;
        this.encoder = encoder;
    }

    @Override
    public void run(String... args) {
        for (NguoiDung u : repo.findAll()) {
            if (u.matKhau != null && u.matKhau.startsWith("HASH_PLACEHOLDER")) {
                String pw = DEFAULT_PASSWORDS.getOrDefault(u.tenDangNhap, "ChangeMe@123");
                u.matKhau = encoder.encode(pw);
                repo.save(u);
                log.warn("Đã đặt mật khẩu mặc định cho tài khoản '{}'. Hãy đổi mật khẩu sau khi đăng nhập.", u.tenDangNhap);
            }
        }
    }
}
