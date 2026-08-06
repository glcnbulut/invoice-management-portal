package com.invoiceportal.backend.controller;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.invoiceportal.backend.dto.LoginRequestDTO;
import com.invoiceportal.backend.dto.LoginResponseDTO;
import com.invoiceportal.backend.dto.RegisterRequestDTO;
import com.invoiceportal.backend.dto.RegisterResponseDTO;
import com.invoiceportal.backend.service.AuthService;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public LoginResponseDTO login(
            @RequestBody LoginRequestDTO loginRequestDTO
    ) {
        return authService.login(loginRequestDTO);
    }

    @PostMapping("/register")
    public RegisterResponseDTO register(
            @RequestBody RegisterRequestDTO registerRequestDTO
    ) {
        return authService.register(registerRequestDTO);
    }
}