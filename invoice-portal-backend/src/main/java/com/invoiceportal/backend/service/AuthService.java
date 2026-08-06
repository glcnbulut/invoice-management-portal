package com.invoiceportal.backend.service;

import java.time.LocalDateTime;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.invoiceportal.backend.dto.LoginRequestDTO;
import com.invoiceportal.backend.dto.LoginResponseDTO;
import com.invoiceportal.backend.dto.RegisterRequestDTO;
import com.invoiceportal.backend.dto.RegisterResponseDTO;
import com.invoiceportal.backend.entity.User;
import com.invoiceportal.backend.exception.InvalidCredentialsException;
import com.invoiceportal.backend.exception.UsernameAlreadyExistsException;
import com.invoiceportal.backend.repository.UserRepository;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    public LoginResponseDTO login(LoginRequestDTO loginRequestDTO) {

        User user = userRepository
                .findByUsername(loginRequestDTO.getUsername())
                .orElseThrow(InvalidCredentialsException::new);

        boolean passwordMatches = passwordEncoder.matches(
                loginRequestDTO.getPassword(),
                user.getPassword()
        );

        if (!passwordMatches) {
            throw new InvalidCredentialsException();
        }

        String token = jwtService.generateToken(user.getUsername());

        LoginResponseDTO responseDTO = new LoginResponseDTO();
        responseDTO.setId(user.getId());
        responseDTO.setUsername(user.getUsername());
        responseDTO.setMessage("Giriş başarılı");
        responseDTO.setToken(token);

        return responseDTO;
    }

    public RegisterResponseDTO register(RegisterRequestDTO registerRequestDTO) {

        boolean usernameExists = userRepository
                .findByUsername(registerRequestDTO.getUsername())
                .isPresent();

        if (usernameExists) {
            throw new UsernameAlreadyExistsException();
        }

        User user = new User();

        user.setUsername(registerRequestDTO.getUsername());
        user.setPassword(
                passwordEncoder.encode(registerRequestDTO.getPassword())
        );
        user.setRole("USER");
        user.setStatus(true);
        user.setCreatedAt(LocalDateTime.now());

        User savedUser = userRepository.save(user);

        RegisterResponseDTO responseDTO = new RegisterResponseDTO();
        responseDTO.setId(savedUser.getId());
        responseDTO.setUsername(savedUser.getUsername());
        responseDTO.setMessage("Kullanıcı başarıyla oluşturuldu");

        return responseDTO;
    }
}