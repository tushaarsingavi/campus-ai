package com.campusconnect.campus_ai.controller;

import com.campusconnect.campus_ai.service.AdminDashboardService;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/admin/dashboard")
public class AdminDashboardController {

    private final AdminDashboardService adminDashboardService;

    public AdminDashboardController(AdminDashboardService adminDashboardService) {
        this.adminDashboardService = adminDashboardService;
    }

    /** GET /admin/dashboard — comprehensive admin dashboard data */
    @GetMapping
    public Map<String, Object> getDashboard() {
        return adminDashboardService.getAdminDashboardData();
    }

    /** GET /admin/dashboard/stats — quick statistics only */
    @GetMapping("/stats")
    public Map<String, Object> getStats() {
        return adminDashboardService.getDashboardStats();
    }

    /** GET /admin/dashboard/recent-students — recent student registrations */
    @GetMapping("/recent-students")
    public Map<String, Object> getRecentStudents(@RequestParam(defaultValue = "5") int limit) {
        return Map.of("students", adminDashboardService.getRecentStudents(limit));
    }

    /** GET /admin/dashboard/recent-projects — recently created projects */
    @GetMapping("/recent-projects")
    public Map<String, Object> getRecentProjects(@RequestParam(defaultValue = "5") int limit) {
        return Map.of("projects", adminDashboardService.getRecentProjects(limit));
    }

    /** GET /admin/dashboard/recent-events — recently submitted events */
    @GetMapping("/recent-events")
    public Map<String, Object> getRecentEvents(@RequestParam(defaultValue = "5") int limit) {
        return Map.of("events", adminDashboardService.getRecentEvents(limit));
    }
}