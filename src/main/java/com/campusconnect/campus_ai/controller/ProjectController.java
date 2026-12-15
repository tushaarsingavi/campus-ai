package com.campusconnect.campus_ai.controller;

import com.campusconnect.campus_ai.entity.Project;
import com.campusconnect.campus_ai.entity.ProjectMember;
import com.campusconnect.campus_ai.entity.Student;
import com.campusconnect.campus_ai.repository.ProjectMemberRepository;
import com.campusconnect.campus_ai.repository.ProjectRepository;
import com.campusconnect.campus_ai.repository.StudentRepository;
import com.campusconnect.campus_ai.service.CurrentUserService;
import com.campusconnect.campus_ai.service.ProjectToolService;
import com.campusconnect.campus_ai.service.AuthContext;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/projects")
public class ProjectController {

    private final CurrentUserService currentUserService;
    private final ProjectMemberRepository memberRepository;
    private final ProjectRepository projectRepository;
    private final StudentRepository studentRepository;
    private final ProjectToolService projectToolService;

    public ProjectController(CurrentUserService currentUserService,
                             ProjectMemberRepository memberRepository,
                             ProjectRepository projectRepository,
                             StudentRepository studentRepository,
                             ProjectToolService projectToolService) {
        this.currentUserService = currentUserService;
        this.memberRepository = memberRepository;
        this.projectRepository = projectRepository;
        this.studentRepository = studentRepository;
        this.projectToolService = projectToolService;
    }

    @GetMapping("/mine")
    public List<Map<String, Object>> mine() {
        Long userId;
        try {
            userId = AuthContext.idOrNull();
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException("Unknown demo user");
        }
        currentUserService.requireUser(userId);

        // ACTIVE projects where user is a member (owner is also a member)
        List<ProjectMember> memberships = memberRepository.findByStudentId(userId);
        List<Map<String, Object>> result = new ArrayList<>();
        for (ProjectMember pm : memberships) {
            Project p = pm.getProject();
            if (p == null) continue;
            // Filter to ACTIVE only
            if (!"ACTIVE".equalsIgnoreCase(p.getStatus())) continue;
            if ("HIDDEN".equalsIgnoreCase(p.getStatus())) continue;
            // Avoid duplicates if user appears twice (should not happen)
            if (result.stream().anyMatch(m -> m.get("id").equals(p.getId()))) continue;

            List<ProjectMember> members = memberRepository.findByProjectId(p.getId());
            List<Map<String, Object>> memberDtos = members.stream().map(m -> {
                Map<String, Object> dto = new LinkedHashMap<>();
                dto.put("studentId", m.getStudent().getId());
                dto.put("name", m.getStudent().getName());
                dto.put("role", m.getRole());
                return dto;
            }).collect(Collectors.toList());

            Map<String, Object> dto = new LinkedHashMap<>();
            dto.put("id", p.getId());
            dto.put("name", p.getName());
            dto.put("description", p.getDescription());
            dto.put("domain", p.getDomain());
            dto.put("requiredSkills", p.getRequiredSkills());
            dto.put("status", p.getStatus());
            dto.put("ownerName", p.getOwner() != null ? p.getOwner().getName() : null);
            dto.put("members", memberDtos);
            result.add(dto);
        }
        return result;
    }

    @GetMapping("/completed")
    public List<Map<String, Object>> completed() {
        Long userId;
        try {
            userId = AuthContext.idOrNull();
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException("Unknown demo user");
        }
        currentUserService.requireUser(userId);

        // COMPLETED/ENDED projects where user is a member (owner is also a member)
        List<ProjectMember> memberships = memberRepository.findByStudentId(userId);
        List<Map<String, Object>> result = new ArrayList<>();
        for (ProjectMember pm : memberships) {
            Project p = pm.getProject();
            if (p == null) continue;
            // Filter to COMPLETED/ENDED only
            String status = p.getStatus();
            if (!"COMPLETED".equalsIgnoreCase(status) && !"ENDED".equalsIgnoreCase(status)) continue;
            if ("HIDDEN".equalsIgnoreCase(p.getStatus())) continue;
            if (result.stream().anyMatch(m -> m.get("id").equals(p.getId()))) continue;

            List<ProjectMember> members = memberRepository.findByProjectId(p.getId());
            List<Map<String, Object>> memberDtos = members.stream().map(m -> {
                Map<String, Object> dto = new LinkedHashMap<>();
                dto.put("studentId", m.getStudent().getId());
                dto.put("name", m.getStudent().getName());
                dto.put("role", m.getRole());
                return dto;
            }).collect(Collectors.toList());

            Map<String, Object> dto = new LinkedHashMap<>();
            dto.put("id", p.getId());
            dto.put("name", p.getName());
            dto.put("description", p.getDescription());
            dto.put("domain", p.getDomain());
            dto.put("requiredSkills", p.getRequiredSkills());
            dto.put("status", p.getStatus());
            dto.put("ownerName", p.getOwner() != null ? p.getOwner().getName() : null);
            dto.put("endedAt", p.getEndedAt());
            dto.put("endedByName", p.getEndedBy() != null ? p.getEndedBy().getName() : null);
            dto.put("members", memberDtos);
            result.add(dto);
        }
        return result;
    }

    @GetMapping("/{projectId}")
    public Map<String, Object> getProject(@PathVariable Long projectId) {
        Long userId;
        try {
            userId = AuthContext.idOrNull();
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException("Unknown demo user");
        }
        currentUserService.requireUser(userId);

        Project p = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found: " + projectId));
        if ("HIDDEN".equalsIgnoreCase(p.getStatus())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Project hidden by moderation");
        }

        // Check if user is a member
        List<ProjectMember> members = memberRepository.findByProjectId(p.getId());
        boolean isMember = members.stream().anyMatch(m -> m.getStudent().getId().equals(userId));
        if (!isMember) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not a member of this project");
        }

        boolean isOwner = p.getOwner() != null && p.getOwner().getId().equals(userId);

        List<Map<String, Object>> memberDtos = members.stream().map(m -> {
            Map<String, Object> dto = new LinkedHashMap<>();
            dto.put("studentId", m.getStudent().getId());
            dto.put("name", m.getStudent().getName());
            dto.put("role", m.getRole());
            return dto;
        }).collect(Collectors.toList());

        Map<String, Object> dto = new LinkedHashMap<>();
        dto.put("id", p.getId());
        dto.put("name", p.getName());
        dto.put("description", p.getDescription());
        dto.put("domain", p.getDomain());
        dto.put("requiredSkills", p.getRequiredSkills());
        dto.put("status", p.getStatus());
        dto.put("ownerName", p.getOwner() != null ? p.getOwner().getName() : null);
        dto.put("ownerId", p.getOwner() != null ? p.getOwner().getId() : null);
        dto.put("endedAt", p.getEndedAt());
        dto.put("endedByName", p.getEndedBy() != null ? p.getEndedBy().getName() : null);
        dto.put("isOwner", isOwner);
        dto.put("members", memberDtos);
        return dto;
    }

    @PostMapping
    public Map<String, Object> create(@RequestBody Map<String, Object> body) {
        Long userId = AuthContext.id();
        String name = null;
        String description = null;
        String domain = null;
        String requiredSkills = null;
        if (body != null) {
            Object nameObj = body.get("name");
            if (nameObj instanceof String) {
                name = (String) nameObj;
            }
            Object descObj = body.get("description");
            if (descObj instanceof String) {
                description = (String) descObj;
            }
            Object domainObj = body.get("domain");
            if (domainObj instanceof String) {
                domain = (String) domainObj;
            }
            Object skillsObj = body.get("requiredSkills");
            if (skillsObj instanceof String) {
                requiredSkills = (String) skillsObj;
            }
        }
        var summary = projectToolService.createProject(userId, name, description, domain, requiredSkills);
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("id", summary.id());
        result.put("name", summary.name());
        result.put("domain", summary.domain() != null ? summary.domain() : "");
        result.put("requiredSkills", summary.requiredSkills() != null ? summary.requiredSkills() : "");
        result.put("status", summary.status());
        result.put("ownerName", summary.ownerName() != null ? summary.ownerName() : "");
        return result;
    }

    @PostMapping("/{projectId}/end")
    public Map<String, Object> endProject(@PathVariable Long projectId) {
        Long userId = AuthContext.id();
        var summary = projectToolService.endProject(userId, projectId);
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("id", summary.id());
        result.put("name", summary.name());
        result.put("status", summary.status());
        result.put("endedAt", summary.endedAt());
        result.put("endedByName", summary.endedByName());
        return result;
    }

    @PostMapping("/{projectId}/members")
    public Map<String, Object> addMember(@PathVariable Long projectId,
                                         @RequestBody Map<String, Object> body) {
        Long userId = AuthContext.id();
        Long studentId = null;
        if (body != null) {
            Object studentIdObj = body.get("studentId");
            if (studentIdObj instanceof Number) {
                studentId = ((Number) studentIdObj).longValue();
            } else if (studentIdObj instanceof String) {
                try {
                    studentId = Long.valueOf((String) studentIdObj);
                } catch (NumberFormatException ignored) {}
            }
            if (studentId == null && body.get("memberId") != null) {
                Object memberIdObj = body.get("memberId");
                if (memberIdObj instanceof Number) {
                    studentId = ((Number) memberIdObj).longValue();
                } else if (memberIdObj instanceof String) {
                    try {
                        studentId = Long.valueOf((String) memberIdObj);
                    } catch (NumberFormatException ignored) {}
                }
            }
        }
        if (studentId == null) throw new IllegalArgumentException("studentId required");
        var m = projectToolService.addMember(userId, projectId, studentId);
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("studentId", m.studentId());
        result.put("name", m.name());
        result.put("role", m.role());
        return result;
    }

    @GetMapping("/search-students")
    public List<Map<String, Object>> searchStudents(@RequestParam(required = false) String q) {
        Long userId;
        try {
            userId = AuthContext.idOrNull();
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException("Unknown demo user");
        }
        currentUserService.requireUser(userId);

        if (q == null || q.trim().length() < 2) {
            return List.of();
        }

        // Get current user's projects to exclude members
        List<ProjectMember> myMemberships = memberRepository.findByStudentId(userId);
        Set<Long> memberIds = new HashSet<>();
        for (ProjectMember pm : myMemberships) {
            Project p = pm.getProject();
            if (p != null && "ACTIVE".equalsIgnoreCase(p.getStatus())) {
                List<ProjectMember> members = memberRepository.findByProjectId(p.getId());
                for (ProjectMember m : members) {
                    memberIds.add(m.getStudent().getId());
                }
            }
        }
        memberIds.add(userId); // Exclude self

        // Search all students and filter
        List<Student> allStudents = studentRepository.findAll();
        String query = q.toLowerCase();
        List<Map<String, Object>> results = allStudents.stream()
                .filter(s -> !s.isSuspended())
                .filter(s -> !memberIds.contains(s.getId()))
                .filter(s -> s.getName().toLowerCase().contains(query) ||
                        (s.getSkills() != null && s.getSkills().toLowerCase().contains(query)) ||
                        (s.getBranch() != null && s.getBranch().toLowerCase().contains(query)))
                .limit(10)
                .map(s -> {
                    Map<String, Object> dto = new LinkedHashMap<>();
                    dto.put("id", s.getId());
                    dto.put("name", s.getName());
                    dto.put("branch", s.getBranch());
                    dto.put("year", s.getYear());
                    dto.put("skills", s.getSkills());
                    dto.put("availability", s.getAvailability());
                    return dto;
                })
                .collect(Collectors.toList());
        return results;
    }

    private Long toLong(Object v) {
        if (v instanceof Number) {
            return ((Number) v).longValue();
        }
        if (v instanceof String) {
            String s = (String) v;
            if (!s.isBlank()) {
                try {
                    return Long.valueOf(s.trim());
                } catch (NumberFormatException ignored) {}
            }
        }
        return null;
    }
}