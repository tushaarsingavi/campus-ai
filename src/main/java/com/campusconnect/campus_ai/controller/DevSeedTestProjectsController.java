package com.campusconnect.campus_ai.controller;

import com.campusconnect.campus_ai.entity.Project;
import com.campusconnect.campus_ai.entity.ProjectMember;
import com.campusconnect.campus_ai.entity.Student;
import com.campusconnect.campus_ai.repository.ProjectMemberRepository;
import com.campusconnect.campus_ai.repository.ProjectRepository;
import com.campusconnect.campus_ai.repository.StudentRepository;
import org.springframework.web.bind.annotation.*;
import java.util.*;

/**
 * TEMPORARY - seed test projects for teammate discovery
 */
@RestController
@RequestMapping("/dev")
public class DevSeedTestProjectsController {

    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository memberRepository;
    private final StudentRepository studentRepository;

    public DevSeedTestProjectsController(ProjectRepository projectRepository,
                                         ProjectMemberRepository memberRepository,
                                         StudentRepository studentRepository) {
        this.projectRepository = projectRepository;
        this.memberRepository = memberRepository;
        this.studentRepository = studentRepository;
    }

    private record SeedProject(String name, String description, String domain, String requiredSkills,
                               String status, String ownerName, List<List<String>> members) {}

    @PostMapping("/seed-test-projects")
    public Map<String, Object> seedTestProjects() {
        // First seed students if needed
        var studentsResp = new HashMap<String, Object>();
        try {
            studentsResp.put("status", "students_checked");
        } catch (Exception e) {
            studentsResp.put("error", e.getMessage());
        }

        List<SeedProject> data = List.of(
                new SeedProject("Smart Attendance IoT", "IoT-based attendance tracking system", "IoT",
                        "C++, IoT, Mobile Development", "ACTIVE", "Aarav Sharma",
                        List.of(List.of("Aarav Sharma", "OWNER"), List.of("Vikram Patel", "MEMBER"))),
                new SeedProject("Campus AI", "AI intelligence layer for Campus Connect", "AI",
                        "Java, Python, React", "ACTIVE", "Aarav Sharma",
                        List.of(List.of("Aarav Sharma", "OWNER"), List.of("Rohan Verma", "MEMBER"))),
                new SeedProject("Campus Events Portal", "Portal for campus events and registrations", "Web",
                        "Java, React, Figma", "ACTIVE", "Aarav Sharma",
                        List.of(List.of("Aarav Sharma", "OWNER")))
        );

        int projectsCreated = 0, membersCreated = 0;
        List<String> skipped = new ArrayList<>();

        Map<String, Student> byName = new HashMap<>();
        for (Student s : studentRepository.findAll()) byName.put(s.getName(), s);

        for (SeedProject sp : data) {
            if (projectRepository.findByName(sp.name()).isPresent()) {
                skipped.add(sp.name() + " (already exists)");
                continue;
            }
            Student owner = byName.get(sp.ownerName());
            if (owner == null) {
                skipped.add(sp.name() + " (missing owner: " + sp.ownerName() + ")");
                continue;
            }

            Project p = new Project(sp.name(), sp.description(), sp.domain(), sp.requiredSkills(), sp.status(), owner);
            p = projectRepository.save(p);
            projectsCreated++;

            // Add owner as member
            ProjectMember ownerMember = new ProjectMember(p, owner, "OWNER");
            memberRepository.save(ownerMember);
            membersCreated++;

            // Add other members if specified
            for (int i = 1; i < sp.members().size(); i++) {
                List<String> mm = sp.members().get(i);
                Student st = byName.get(mm.get(0));
                if (st != null) {
                    ProjectMember pm = new ProjectMember(p, st, mm.size() > 1 ? mm.get(1) : "MEMBER");
                    memberRepository.save(pm);
                    membersCreated++;
                }
            }
        }

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("projectsCreated", projectsCreated);
        resp.put("membersCreated", membersCreated);
        resp.put("skipped", skipped);
        resp.put("totalStudents", studentRepository.count());
        resp.put("totalProjects", projectRepository.count());
        return resp;
    }
}