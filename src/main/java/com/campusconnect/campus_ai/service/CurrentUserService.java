package com.campusconnect.campus_ai.service;

import com.campusconnect.campus_ai.entity.Student;
import com.campusconnect.campus_ai.entity.enums.UserRole;
import com.campusconnect.campus_ai.repository.StudentRepository;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Resolves the acting user's identity and profile.
 *
 * Identity comes from the JWT principal ({@link AuthContext}) rather than the
 * retired {@code X-Demo-User} header. Student profiles live in a separate table
 * with independent auto-increment IDs.
 */
@Service
public class CurrentUserService {

    private final StudentRepository studentRepository;

    public CurrentUserService(StudentRepository studentRepository) {
        this.studentRepository = studentRepository;
    }

    /** Student entity for a student id; used by student-only flows. */
    public Student requireUser(Long studentId) {
        if (studentId == null) throw new IllegalArgumentException("Unknown demo user");
        return studentRepository.findById(studentId)
                .orElseThrow(() -> new IllegalArgumentException("Unknown demo user"));
    }

    /**
     * Role-aware profile for the acting principal.
     */
    public Map<String, Object> resolveProfile(CurrentUser cu) {
        UserRole profileRole = cu.role().profileRole();
        if (profileRole == null) {
            throw new IllegalArgumentException("No profile for an admin account: " + cu.email());
        }

        Map<String, Object> profile = new LinkedHashMap<>();
        profile.put("role", profileRole.token());
        profile.put("id", cu.actingId());

        switch (profileRole) {
            case STUDENT -> {
                Student s = studentRepository.findById(cu.actingId())
                        .orElseThrow(() -> new IllegalArgumentException("Unknown user: " + cu.email()));
                profile.put("name", s.getName());
                profile.put("branch", s.getBranch());
                profile.put("year", s.getYear());
                profile.put("skills", s.getSkills());
                profile.put("interests", s.getInterests());
                profile.put("bio", s.getBio());
                profile.put("githubUrl", s.getGithubUrl());
                profile.put("linkedinUrl", s.getLinkedinUrl());
                profile.put("availability", s.getAvailability());
            }
            default -> throw new IllegalArgumentException("Unknown role: " + cu.role());
        }
        return profile;
    }

    public List<Student> listAll() {
        return studentRepository.findAll();
    }
}
