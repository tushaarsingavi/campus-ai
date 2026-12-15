package com.campusconnect.campus_ai.service;

import com.campusconnect.campus_ai.entity.Event;
import com.campusconnect.campus_ai.entity.ModerationReport;
import com.campusconnect.campus_ai.entity.Project;
import com.campusconnect.campus_ai.entity.Student;
import com.campusconnect.campus_ai.entity.User;
import com.campusconnect.campus_ai.entity.enums.UserRole;
import com.campusconnect.campus_ai.repository.EventRepository;
import com.campusconnect.campus_ai.repository.ModerationReportRepository;
import com.campusconnect.campus_ai.repository.ProjectRepository;
import com.campusconnect.campus_ai.repository.StudentRepository;
import com.campusconnect.campus_ai.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class AdminDashboardService {

    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final ProjectRepository projectRepository;
    private final EventRepository eventRepository;
    private final ModerationReportRepository reportRepository;

    public AdminDashboardService(UserRepository userRepository,
                                 StudentRepository studentRepository,
                                 ProjectRepository projectRepository,
                                 EventRepository eventRepository,
                                 ModerationReportRepository reportRepository) {
        this.userRepository = userRepository;
        this.studentRepository = studentRepository;
        this.projectRepository = projectRepository;
        this.eventRepository = eventRepository;
        this.reportRepository = reportRepository;
    }

    public Map<String, Object> getDashboardStats() {
        Map<String, Object> stats = new LinkedHashMap<>();

        // Total registered students
        long totalStudents = studentRepository.count();
        stats.put("totalStudents", totalStudents);

        // Total active projects (ACTIVE status, not HIDDEN)
        List<Project> allProjects = projectRepository.findAll();
        long activeProjects = allProjects.stream()
                .filter(p -> "ACTIVE".equalsIgnoreCase(p.getStatus()))
                .filter(p -> !"HIDDEN".equalsIgnoreCase(p.getStatus()))
                .count();
        stats.put("activeProjects", activeProjects);

        // Total completed projects (COMPLETED or ENDED status)
        long completedProjects = allProjects.stream()
                .filter(p -> "COMPLETED".equalsIgnoreCase(p.getStatus()) || "ENDED".equalsIgnoreCase(p.getStatus()))
                .count();
        stats.put("completedProjects", completedProjects);

        // Total events
        long totalEvents = eventRepository.count();
        stats.put("totalEvents", totalEvents);

        // Pending event approvals (hidden events)
        long pendingEventApprovals = eventRepository.findAll().stream()
                .filter(Event::isHidden)
                .count();
        stats.put("pendingEventApprovals", pendingEventApprovals);

        // Approved events (not hidden)
        long approvedEvents = eventRepository.findAll().stream()
                .filter(e -> !e.isHidden())
                .count();
        stats.put("approvedEvents", approvedEvents);

        // Rejected events - we don't have a rejected status, but we can count hidden events that are old
        // or events with moderation reports resolved as DISMISSED
        // For now, count as 0 or use a different approach
        long rejectedEvents = 0L;
        stats.put("rejectedEvents", rejectedEvents);

        return stats;
    }

    public List<Map<String, Object>> getRecentStudents(int limit) {
        List<Student> students = studentRepository.findAll();
        return students.stream()
                .sorted(Comparator.comparing(Student::getId).reversed())
                .limit(limit)
                .map(s -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", s.getId());
                    m.put("name", s.getName());
                    m.put("branch", s.getBranch());
                    m.put("year", s.getYear());
                    m.put("availability", s.getAvailability());
                    return m;
                })
                .collect(Collectors.toList());
    }

    public List<Map<String, Object>> getRecentProjects(int limit) {
        List<Project> projects = projectRepository.findAll();
        return projects.stream()
                .sorted(Comparator.comparing(Project::getId).reversed())
                .limit(limit)
                .map(p -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", p.getId());
                    m.put("name", p.getName());
                    m.put("domain", p.getDomain());
                    m.put("status", p.getStatus());
                    m.put("ownerName", p.getOwner() != null ? p.getOwner().getName() : "Unknown");
                    return m;
                })
                .collect(Collectors.toList());
    }

    public List<Map<String, Object>> getRecentEvents(int limit) {
        List<Event> events = eventRepository.findAll();
        return events.stream()
                .sorted(Comparator.comparing(Event::getId).reversed())
                .limit(limit)
                .map(e -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", e.getId());
                    m.put("title", e.getTitle());
                    m.put("type", e.getType());
                    m.put("eventDate", e.getEventDate() != null ? e.getEventDate().toString() : null);
                    m.put("isHidden", e.isHidden());
                    m.put("status", e.isHidden() ? "PENDING" : "APPROVED");
                    return m;
                })
                .collect(Collectors.toList());
    }

    public Map<String, Object> getAdminDashboardData() {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("stats", getDashboardStats());
        data.put("recentStudents", getRecentStudents(5));
        data.put("recentProjects", getRecentProjects(5));
        data.put("recentEvents", getRecentEvents(5));
        return data;
    }
}