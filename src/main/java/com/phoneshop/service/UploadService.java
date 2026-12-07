package com.phoneshop.service;

import com.phoneshop.common.ApiException;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

/** Lưu ảnh sản phẩm: chỉ nhận jpg/png/gif/webp, kiểm tra cả đuôi tệp lẫn chữ ký đầu tệp. */
@Service
public class UploadService {
    private static final Set<String> EXT = Set.of("jpg", "jpeg", "png", "gif", "webp");

    private final Path dir;

    public UploadService(@Value("${app.upload-dir}") String uploadDir) {
        this.dir = Paths.get(uploadDir).toAbsolutePath().normalize();
    }

    public String save(MultipartFile file) {
        if (file == null || file.isEmpty()) throw ApiException.bad("Chưa chọn tệp ảnh.");
        String original = file.getOriginalFilename() == null ? "" : file.getOriginalFilename();
        int dot = original.lastIndexOf('.');
        String ext = dot < 0 ? "" : original.substring(dot + 1).toLowerCase(Locale.ROOT);
        if (!EXT.contains(ext)) throw ApiException.bad("Chỉ chấp nhận ảnh JPG, PNG, GIF hoặc WEBP.");

        try (InputStream in = file.getInputStream()) {
            byte[] head = in.readNBytes(12);
            if (!looksLikeImage(head)) throw ApiException.bad("Tệp không phải là ảnh hợp lệ.");
        } catch (IOException e) {
            throw ApiException.bad("Không đọc được tệp tải lên.");
        }

        String name = UUID.randomUUID() + "." + ext;     // không dùng tên người dùng gửi lên
        try (InputStream in = file.getInputStream()) {
            Files.createDirectories(dir);
            Files.copy(in, dir.resolve(name), StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            throw new IllegalStateException("Không lưu được ảnh.", e);
        }
        return "/uploads/" + name;
    }

    private static boolean looksLikeImage(byte[] h) {
        if (h.length < 4) return false;
        boolean jpg = (h[0] & 0xFF) == 0xFF && (h[1] & 0xFF) == 0xD8 && (h[2] & 0xFF) == 0xFF;
        boolean png = (h[0] & 0xFF) == 0x89 && h[1] == 'P' && h[2] == 'N' && h[3] == 'G';
        boolean gif = h[0] == 'G' && h[1] == 'I' && h[2] == 'F' && h[3] == '8';
        boolean webp = h.length >= 12 && h[0] == 'R' && h[1] == 'I' && h[2] == 'F' && h[3] == 'F'
                && h[8] == 'W' && h[9] == 'E' && h[10] == 'B' && h[11] == 'P';
        return jpg || png || gif || webp;
    }
}
