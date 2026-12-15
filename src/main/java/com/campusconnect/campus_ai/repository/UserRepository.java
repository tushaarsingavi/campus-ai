package com.campusconnect.campus_ai.repository;

import com.campusconnect.campus_ai.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);

    @Modifying
    @Transactional
    @Query("UPDATE User u SET u.email = :email WHERE u.id = :id")
    int updateEmailById(@Param("id") Long id, @Param("email") String email);

    @Modifying
    @Transactional
    @Query("UPDATE User u SET u.passwordHash = :passwordHash WHERE u.id = :id")
    int updatePasswordHashById(@Param("id") Long id, @Param("passwordHash") String passwordHash);

    @Modifying
    @Transactional
    @Query("UPDATE User u SET u.fullName = :fullName WHERE u.id = :id")
    int updateFullNameById(@Param("id") Long id, @Param("fullName") String fullName);

    @Modifying
    @Transactional
    @Query("UPDATE User u SET u.enabled = :enabled WHERE u.id = :id")
    int updateEnabledById(@Param("id") Long id, @Param("enabled") boolean enabled);
}
