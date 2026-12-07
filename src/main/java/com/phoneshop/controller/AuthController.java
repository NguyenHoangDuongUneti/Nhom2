package com.phoneshop.controller;

import com.phoneshop.dto.Dtos.*;
import com.phoneshop.security.AuthUser;
import com.phoneshop.service.AuthService;
import jakarta.validation.Valid;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class AuthController {
    private final AuthService service;

    public AuthController(AuthService service) {
        this.service = service;
    }

    @PostMapping("/auth/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(@Valid @RequestBody RegisterRequest r) {
        return service.register(r);
    }

    @PostMapping("/auth/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest r) {
        return service.login(r);
    }

    @GetMapping("/me")
    public UserDto me(@AuthenticationPrincipal AuthUser me) {
        return service.me(me.id());
    }

    @PutMapping("/me")
    public UserDto updateProfile(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody ProfileRequest r) {
        return service.updateProfile(me.id(), r);
    }

    @PutMapping("/me/password")
    public Map<String, String> changePassword(@AuthenticationPrincipal AuthUser me,
                                              @Valid @RequestBody PasswordRequest r) {
        service.changePassword(me.id(), r);
        return Map.of("message", "Đổi mật khẩu thành công.");
    }
}
