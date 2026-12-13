package com.campusconnect.campus_ai.repository;

import com.campusconnect.campus_ai.entity.TeamApplication;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TeamApplicationRepository extends JpaRepository<TeamApplication, Long> {
    Optional<TeamApplication> findByPostIdAndStudentId(Long postId, Long studentId);
    List<TeamApplication> findByPostIdOrderByCreatedAtDesc(Long postId);
    List<TeamApplication> findByPostIdAndStatusOrderByCreatedAtDesc(Long postId, String status);
    List<TeamApplication> findByStudentIdOrderByCreatedAtDesc(Long studentId);
    List<TeamApplication> findByStudentIdAndStatusOrderByCreatedAtDesc(Long studentId, String status);
    long countByPostIdAndStatus(Long postId, String status);
}