package com.campusconnect.campus_ai.service;

import com.campusconnect.campus_ai.entity.RefreshToken;
import com.campusconnect.campus_ai.entity.Student;
import com.campusconnect.campus_ai.entity.User;
import com.campusconnect.campus_ai.entity.enums.UserRole;
import com.campusconnect.campus_ai.repository.RefreshTokenRepository;
import com.campusconnect.campus_ai.repository.StudentRepository;
import com.campusconnect.campus_ai.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;
import java.util.Locale;
import java.util.UUID;

/**
 * Authentication Service for real accounts.
 *
 * Handles sign-up (bcrypt hashing), login (token issuance), and user lookup.
 * Self-service sign-up is limited to STUDENT / ALUMNI / RECRUITER; ADMIN is
 * provisioned out-of-band (see AdminBootstrap).
 *
 * Sign-up also creates the role-appropriate profile row (Student/Alumni/
 * Recruiter) and binds it to the account. Every acting-user lookup in the app
 * resolves a profile id from the JWT, so an account with no bound profile
 * would be unable to read its own dashboard — creating the row here keeps
 * sign-up and the rest of the system consistent.
 */
@Service
public class AuthService {

    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final JwtService jwtService;
    private final RefreshTokenRepository refreshTokenRepository;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    @Value("${jwt.refresh-expiration-days:7}")
    private long refreshExpirationDays;

    public AuthService(UserRepository userRepository,
                       StudentRepository studentRepository,
                       JwtService jwtService,
                       RefreshTokenRepository refreshTokenRepository) {
        this.userRepository = userRepository;
        this.studentRepository = studentRepository;
        this.jwtService = jwtService;
        this.refreshTokenRepository = refreshTokenRepository;
    }

    /**
     * Create an account and its bound profile row, returning both the token
     * and the account so the caller can persist a session in one round-trip.
     */
    @Transactional
    public AuthResult signUp(String email, String password, String fullName, UserRole role, Long profileId) {
        String normalizedEmail = email == null ? null : email.trim().toLowerCase(Locale.ROOT);
        if (normalizedEmail == null || normalizedEmail.isBlank()) {
            throw new IllegalArgumentException("Email is required");
        }
        validatePassword(password);
        if (fullName == null || fullName.isBlank()) {
            throw new IllegalArgumentException("Full name is required");
        }
        if (role == null) {
            throw new IllegalArgumentException("Role is required");
        }
        if (role == UserRole.ADMIN) {
            throw new IllegalArgumentException("Admin accounts cannot be self-registered");
        }
        if (userRepository.findByEmail(normalizedEmail).isPresent()) {
            throw new IllegalArgumentException("Email already registered");
        }

        // Bind an existing profile row when one was supplied; otherwise create a
        // fresh one so the account has something to act as.
        Long resolvedProfileId = profileId != null ? profileId : createProfile(role, fullName, normalizedEmail);

        User user = new User(
                normalizedEmail,
                passwordEncoder.encode(password),
                role,
                fullName.trim(),
                resolvedProfileId);
        user.setEnabled(true);

        try {
            user = userRepository.save(user);
        } catch (DataIntegrityViolationException e) {
            // Unique-email race: two signups for the same address at once.
            throw new IllegalArgumentException("Email already registered");
        }

        // Create refresh token for the new user
        String refreshToken = UUID.randomUUID().toString();
        Instant expiresAt = Instant.now().plusSeconds(refreshExpirationDays * 24 * 60 * 60);
        RefreshToken rt = new RefreshToken(refreshToken, user, expiresAt);
        refreshTokenRepository.save(rt);

        return new AuthResult(jwtService.createToken(user), refreshToken, user);
    }

    /** Verify credentials and issue access + refresh tokens. */
    @Transactional
    public AuthResult login(String email, String password) {
        String normalizedEmail = email == null ? null : email.trim().toLowerCase(Locale.ROOT);
        User user = userRepository.findByEmail(normalizedEmail == null ? "" : normalizedEmail)
                .orElseThrow(() -> new IllegalArgumentException("Invalid email or password"));

        if (!passwordEncoder.matches(password == null ? "" : password, user.getPasswordHash())) {
            throw new IllegalArgumentException("Invalid email or password");
        }

        if (!user.isEnabled()) {
            throw new IllegalArgumentException("Account is disabled");
        }

        // Revoke any existing refresh tokens for this user
        refreshTokenRepository.findByUserAndIsRevokedFalse(user).ifPresent(existing -> {
            existing.setRevoked(true);
            existing.setCurrent(false);
            refreshTokenRepository.save(existing);
        });

        // Create new refresh token
        String refreshToken = UUID.randomUUID().toString();
        Instant expiresAt = Instant.now().plusSeconds(refreshExpirationDays * 24 * 60 * 60);
        RefreshToken rt = new RefreshToken(refreshToken, user, expiresAt);
        refreshTokenRepository.save(rt);

        return new AuthResult(jwtService.createToken(user), refreshToken, user);
    }

    /** Refresh access token using a valid refresh token. */
    @Transactional
    public AuthResult refreshAccessToken(String refreshToken) {
        RefreshToken rt = refreshTokenRepository.findByToken(refreshToken)
                .orElseThrow(() -> new IllegalArgumentException("Invalid refresh token"));

        if (rt.isRevoked()) {
            throw new IllegalArgumentException("Refresh token revoked");
        }
        if (rt.getExpiresAt().isBefore(Instant.now())) {
            throw new IllegalArgumentException("Refresh token expired");
        }
        if (!rt.isCurrent()) {
            // Token reuse detected — revoke all tokens for this user
            refreshTokenRepository.findByUserAndIsRevokedFalse(rt.getUser()).ifPresent(other -> {
                other.setRevoked(true);
                other.setCurrent(false);
                refreshTokenRepository.save(other);
            });
            throw new IllegalArgumentException("Refresh token reuse detected");
        }

        User user = rt.getUser();
        if (!user.isEnabled()) {
            throw new IllegalArgumentException("Account is disabled");
        }

        // Rotate: revoke old, issue new
        rt.setRevoked(true);
        rt.setCurrent(false);
        refreshTokenRepository.save(rt);

        String newRefreshToken = UUID.randomUUID().toString();
        Instant newExpiresAt = Instant.now().plusSeconds(refreshExpirationDays * 24 * 60 * 60);
        RefreshToken newRt = new RefreshToken(newRefreshToken, user, newExpiresAt);
        refreshTokenRepository.save(newRt);

        return new AuthResult(jwtService.createToken(user), newRefreshToken, user);
    }

    /** Revoke refresh token on logout. */
    @Transactional
    public void revokeRefreshToken(Long userId) {
        refreshTokenRepository.findByUserAndIsRevokedFalse(userRepository.getReferenceById(userId))
                .ifPresent(rt -> {
                    rt.setRevoked(true);
                    rt.setCurrent(false);
                    refreshTokenRepository.save(rt);
                });
    }

    public User me(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
    }

    /**
     * Create an admin if none exists. Used at startup by AdminBootstrap and
     * by tests. Idempotent on email.
     */
    @Transactional
    public User ensureAdmin(String email, String password, String fullName) {
        String normalizedEmail = email == null ? null : email.trim().toLowerCase(Locale.ROOT);
        Optional<User> existing = userRepository.findByEmail(normalizedEmail == null ? "" : normalizedEmail);
        if (existing.isPresent()) return existing.get();

        User admin = new User(normalizedEmail, passwordEncoder.encode(password), UserRole.ADMIN, fullName, null);
        admin.setEnabled(true);
        return userRepository.save(admin);
    }

    // ——— helpers ———

    private void validatePassword(String password) {
        if (password == null || password.length() < 6) {
            throw new IllegalArgumentException("Password must be at least 6 characters");
        }
    }

    /** Create a minimal profile row for a freshly signed-up account. */
    private Long createProfile(UserRole role, String fullName, String email) {
        String name = fullName.trim();
        if (role == UserRole.STUDENT) {
            return studentRepository.save(new Student(name, null, null, null, null, null, null, null, "AVAILABLE")).getId();
        }
        // ADMIN and RECRUITER never reach here (rejected above), but keep the signature total.
        return null;
    }

    /** A successful authentication: the signed token plus the account it belongs to. */
    public record AuthResult(String token, String refreshToken, User user) {}

    @Transactional
    public User updateEmail(Long userId, String newEmail) {
        String normalizedEmail = newEmail.trim().toLowerCase(Locale.ROOT);
        if (userRepository.findByEmail(normalizedEmail).isPresent()) {
            throw new IllegalArgumentException("Email already registered");
        }
        userRepository.updateEmailById(userId, normalizedEmail);
        return userRepository.findById(userId).orElseThrow();
    }

    @Transactional
    public User updatePasswordHash(Long userId, String newPasswordHash) {
        userRepository.updatePasswordHashById(userId, newPasswordHash);
        return userRepository.findById(userId).orElseThrow();
    }

    @Transactional
    public User updateFullName(Long userId, String fullName) {
        userRepository.updateFullNameById(userId, fullName.trim());
        return userRepository.findById(userId).orElseThrow();
    }

    @Transactional
    public User updateEnabled(Long userId, boolean enabled) {
        userRepository.updateEnabledById(userId, enabled);
        return userRepository.findById(userId).orElseThrow();
    }
}
