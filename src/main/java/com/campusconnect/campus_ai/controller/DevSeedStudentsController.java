package com.campusconnect.campus_ai.controller;

import com.campusconnect.campus_ai.entity.Student;
import com.campusconnect.campus_ai.repository.StudentRepository;
import org.springframework.web.bind.annotation.*;
import java.util.*;
import java.util.Optional;

/**
 * TEMPORARY - seed demo students
 */
@RestController
@RequestMapping("/dev")
public class DevSeedStudentsController {

    private final StudentRepository studentRepository;

    public DevSeedStudentsController(StudentRepository studentRepository) {
        this.studentRepository = studentRepository;
    }

    private record SeedStudent(String name, String branch, Integer year, String skills, String availability) {}

    @PostMapping("/seed-students")
    public Map<String, Object> seedStudents() {
        List<SeedStudent> data = List.of(
                new SeedStudent("Aarav Sharma", "Computer Science", 3, "Java, Python, React, Spring Boot", "AVAILABLE"),
                new SeedStudent("Rohan Verma", "Electronics", 2, "Python, Machine Learning, TensorFlow", "AVAILABLE"),
                new SeedStudent("Priya Patel", "Computer Science", 4, "React, Node.js, TypeScript", "AVAILABLE"),
                new SeedStudent("Vikram Patel", "Electronics", 3, "C++, IoT, Embedded Systems", "BUSY"),
                new SeedStudent("Simran Singh", "Information Technology", 3, "Java, Spring Boot, PostgreSQL", "AVAILABLE"),
                new SeedStudent("Karan Mehta", "Computer Science", 2, "Machine Learning, PyTorch, Deep Learning", "AVAILABLE"),
                new SeedStudent("Ananya Rao", "Computer Science", 3, "React, JavaScript, Node.js", "AVAILABLE"),
                new SeedStudent("Arjun Das", "Electronics", 4, "C++, Embedded Systems, RTOS", "AVAILABLE"),
                new SeedStudent("Neha Joshi", "Information Technology", 2, "Python, Django, Data Science", "AVAILABLE"),
                new SeedStudent("Rohit Kumar", "Computer Science", 3, "Java, Spring Boot, Hibernate", "AVAILABLE")
        );

        int created = 0;
        for (SeedStudent sd : data) {
            Optional<Student> existing = studentRepository.findAll().stream()
                    .filter(s -> s.getName().equals(sd.name()))
                    .findFirst();
            if (existing.isPresent()) continue;
            Student s = new Student(
                    sd.name(),
                    sd.branch(),
                    sd.year(),
                    sd.skills(),
                    null,  // interests
                    null,  // bio
                    null,  // githubUrl
                    null,  // linkedinUrl
                    sd.availability()
            );
            studentRepository.save(s);
            created++;
        }

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("created", created);
        resp.put("total", studentRepository.count());
        return resp;
    }
}