package com.campusconnect.campus_ai.repository;

import com.campusconnect.campus_ai.entity.RefreshToken;
import com.campusconnect.campus_ai.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface RefreshTokenRepository extends JpaRepository<RefreshToken, Long> {

    Optional<RefreshToken> findByToken(String token);

    Optional<RefreshToken> findByUserAndIsRevokedFalse(User user);

    void deleteByUser(User user);
}