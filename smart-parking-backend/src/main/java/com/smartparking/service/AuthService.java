package com.smartparking.service;

import com.smartparking.dto.AuthDtos.AuthResponse;
import com.smartparking.dto.AuthDtos.LoginRequest;
import com.smartparking.dto.AuthDtos.RegisterRequest;
import com.smartparking.entity.Role;
import com.smartparking.entity.User;
import com.smartparking.entity.UserStatus;
import com.smartparking.exception.BadRequestException;
import com.smartparking.exception.ConflictException;
import com.smartparking.mapper.EntityMapper;
import com.smartparking.repository.UserRepository;
import com.smartparking.security.JwtTokenProvider;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Authentication Service handling BCrypt password hashing, registration, and JWT token issuance.
 */
@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final EntityMapper entityMapper;

    @Transactional
    public AuthResponse register(RegisterRequest req) {
        if (userRepository.existsByEmailIgnoreCase(req.getEmail())) {
            throw new ConflictException("An account with this email already exists");
        }

        User user = User.builder()
                .name(req.getName().trim())
                .email(req.getEmail().toLowerCase().trim())
                .password(passwordEncoder.encode(req.getPassword()))
                .phone(req.getPhone().trim())
                .role(Role.USER)
                .status(UserStatus.ACTIVE)
                .build();

        User saved = userRepository.save(user);
        String token = jwtTokenProvider.generateToken(saved);

        return AuthResponse.builder()
                .token(token)
                .type("Bearer")
                .user(entityMapper.toUserDto(saved))
                .build();
    }

    public AuthResponse login(LoginRequest req) {
        User user = userRepository.findByEmailIgnoreCase(req.getEmail().trim())
                .orElseThrow(() -> new BadRequestException("Invalid email or password credentials"));

        if (!passwordEncoder.matches(req.getPassword(), user.getPassword())) {
            throw new BadRequestException("Invalid email or password credentials");
        }

        if (user.getStatus() != UserStatus.ACTIVE) {
            throw new BadRequestException("Account is currently " + user.getStatus());
        }

        String token = jwtTokenProvider.generateToken(user);

        return AuthResponse.builder()
                .token(token)
                .type("Bearer")
                .user(entityMapper.toUserDto(user))
                .build();
    }
}
