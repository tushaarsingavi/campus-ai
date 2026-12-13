package com.campusconnect.campus_ai.controller;

import com.campusconnect.campus_ai.entity.Student;
import com.campusconnect.campus_ai.repository.StudentRepository;
import com.campusconnect.campus_ai.service.CurrentUserService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/demo")
public class DemoUserController {

    private final CurrentUserService currentUserService;
    private final StudentRepository studentRepository;

    public DemoUserController(CurrentUserService currentUserService,
                              StudentRepository studentRepository) {
        this.currentUserService = currentUserService;
        this.studentRepository = studentRepository;
    }

    /**
     * Lists all demo users (students only).
     * Each entry includes a "role" field so the frontend can build
     * a role-aware login picker and route to the correct dashboard.
     */
    @GetMapping("/users")
    public List<Map<String, Object>> listUsers() {
        List<Map<String, Object>> users = new ArrayList<>();

        for (Student s : currentUserService.listAll()) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", s.getId());
            m.put("role", "student");
            m.put("name", s.getName());
            m.put("branch", s.getBranch());
            m.put("year", s.getYear());
            m.put("skills", s.getSkills());
            users.add(m);
        }
        return users;
    }
}