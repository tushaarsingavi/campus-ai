package com.campusconnect.campus_ai.service;

import com.campusconnect.campus_ai.entity.Student;
import com.campusconnect.campus_ai.repository.StudentRepository;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

/**
 * Role-based dashboards (Phase 2 M5).
 * Aggates per-role views: projects, events, connections, skill growth, activity, etc.
 */
@Service
public class DashboardService {

    private final CurrentUserService currentUserService;
    private final StudentRepository studentRepository;
    private final ProjectToolService projectToolService;
    private final ProjectInviteService projectInviteService;
    private final TeammateRequestService teammateRequestService;
    private final EventAttendanceService eventAttendanceService;
    private final FollowService followService;
    private final NotificationService notificationService;
    private final MessageService messageService;
    private final CommunityService communityService;
    private final ReviewService reviewService;
    private final SkillEndorsementService skillEndorsementService;
    private final BookmarkService bookmarkService;
    private final SkillGraphService skillGraphService;

    public DashboardService(CurrentUserService currentUserService,
                            StudentRepository studentRepository,
                            ProjectToolService projectToolService,
                            ProjectInviteService projectInviteService,
                            TeammateRequestService teammateRequestService,
                            EventAttendanceService eventAttendanceService,
                            FollowService followService,
                            NotificationService notificationService,
                            MessageService messageService,
                            CommunityService communityService,
                            ReviewService reviewService,
                            SkillEndorsementService skillEndorsementService,
                            BookmarkService bookmarkService,
                            SkillGraphService skillGraphService) {
        this.currentUserService = currentUserService;
        this.studentRepository = studentRepository;
        this.projectToolService = projectToolService;
        this.projectInviteService = projectInviteService;
        this.teammateRequestService = teammateRequestService;
        this.eventAttendanceService = eventAttendanceService;
        this.followService = followService;
        this.notificationService = notificationService;
        this.messageService = messageService;
        this.communityService = communityService;
        this.reviewService = reviewService;
        this.skillEndorsementService = skillEndorsementService;
        this.bookmarkService = bookmarkService;
        this.skillGraphService = skillGraphService;
    }

    // ——— Student Dashboard ———

    public Map<String, Object> getStudentDashboard(Long studentId) {
        Student s = currentUserService.requireUser(studentId);

        Map<String, Object> dash = new LinkedHashMap<>();

        // Identity summary
        Map<String, Object> identity = new LinkedHashMap<>();
        identity.put("name", s.getName());
        identity.put("branch", s.getBranch());
        identity.put("year", s.getYear());
        identity.put("availability", s.getAvailability());
        dash.put("identity", identity);

        // Projects (membership + invites)
        try {
            var myProjects = projectToolService.getMyProjects(studentId);
            dash.put("projects", Map.of("count", myProjects.size(), "items", myProjects));
        } catch (Exception e) {
            dash.put("projects", Map.of("count", 0, "items", List.of()));
        }
        try {
            var pendingInvites = projectInviteService.getMyInvites(studentId, "PENDING");
            dash.put("pendingInvites", Map.of("count", pendingInvites.size(), "items", pendingInvites));
        } catch (Exception e) {
            dash.put("pendingInvites", Map.of("count", 0, "items", List.of()));
        }
        try {
            var sentRequests = teammateRequestService.getSentRequests(studentId);
            dash.put("sentRequests", Map.of("count", sentRequests.size(), "items", sentRequests));
        } catch (Exception e) {
            dash.put("sentRequests", Map.of("count", 0, "items", List.of()));
        }

        // Events (RSVPs)
        try {
            var rsvps = eventAttendanceService.getMyEvents(studentId);
            dash.put("events", Map.of("count", rsvps.size(), "items", rsvps));
        } catch (Exception e) {
            dash.put("events", Map.of("count", 0, "items", List.of()));
        }

        // Connections
        try {
            dash.put("connections", followService.getStats(studentId));
        } catch (Exception e) {
            dash.put("connections", Map.of());
        }

        // Reputation
        try {
            dash.put("reputation", reviewService.getReputationForStudent(studentId));
        } catch (Exception e) {
            dash.put("reputation", Map.of());
        }

        // Skill growth recommendations
        try {
            var skillData = skillGraphService.getDashboardData(studentId);
            if (skillData != null && skillData.get("skillsToGrow") != null) {
                dash.put("skillRecommendations", Map.of("recommendations", skillData.get("skillsToGrow")));
            } else {
                dash.put("skillRecommendations", Map.of("recommendations", List.of()));
            }
        } catch (Exception e) {
            dash.put("skillRecommendations", Map.of("recommendations", List.of()));
        }

        // Activity
        try {
            dash.put("unreadNotifications", notificationService.getUnreadCount(studentId));
        } catch (Exception e) {
            dash.put("unreadNotifications", 0);
        }
        try {
            dash.put("unreadMessages", messageService.getUnreadCount(studentId));
        } catch (Exception e) {
            dash.put("unreadMessages", 0);
        }
        try {
            var posts = communityService.getPostsByAuthor(studentId);
            dash.put("posts", Map.of("count", posts.size()));
        } catch (Exception e) {
            dash.put("posts", Map.of("count", 0));
        }
        try {
            dash.put("bookmarks", bookmarkService.saveSummary(studentId));
        } catch (Exception e) {
            dash.put("bookmarks", Map.of());
        }

        return dash;
    }

    // ——— Role detection for /ask routing ———

    public String detectRoleForStudent(Long userId) {
        Student s = studentRepository.findById(userId).orElse(null);
        if (s == null) return null;
        return "student";
    }
}
