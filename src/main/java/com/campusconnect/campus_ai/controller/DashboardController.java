package com.campusconnect.campus_ai.controller;

import com.campusconnect.campus_ai.entity.enums.UserRole;
import com.campusconnect.campus_ai.service.AuthContext;
import com.campusconnect.campus_ai.service.CurrentUser;
import com.campusconnect.campus_ai.service.DashboardService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

/**
 * Role-based dashboards (Phase 2 M5).
 *
 * The acting role comes from the JWT principal (see {@link AuthContext}), not
 * from a client-supplied header.
 */
@RestController
@RequestMapping("/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    /**
     * Student dashboard — project membership, invites, teammate requests,
     * events, connections, reputation, skill recommendations, activity.
     * GET /dashboard/student
     */
    @GetMapping("/student")
    public Map<String, Object> studentDashboard() {
        CurrentUser cu = AuthContext.require();
        if (cu.role() != UserRole.STUDENT) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Student dashboard requires a student login");
        }
        return dashboardService.getStudentDashboard(cu.actingId());
    }
}
