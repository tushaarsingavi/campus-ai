package com.campusconnect.campus_ai.controller;

import com.campusconnect.campus_ai.service.DashboardService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Map;

import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Student dashboard. The acting role now comes from the JWT principal
 * (set here with {@link TestAuth}) rather than a client-supplied header.
 */
@WebMvcTest(DashboardController.class)
class DashboardControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private DashboardService dashboardService;

    // The JWT filter is auto-registered in the web slice; it needs a JwtService
    // and a UserRepository even though these tests set the principal directly
    // via TestAuth. Without the repository mock the filter cannot be
    // constructed and the whole slice fails to load with an
    // UnsatisfiedDependencyException that reads nothing like "missing mock".
    @MockitoBean
    private com.campusconnect.campus_ai.service.JwtService jwtService;

    @MockitoBean
    private com.campusconnect.campus_ai.repository.UserRepository userRepository;

    @AfterEach
    void clearCaller() {
        TestAuth.clear();
    }

    // ——— student ———

    @Test
    void studentDashboardAcceptsStudentIdentity() throws Exception {
        TestAuth.asStudent(1L);
        when(dashboardService.getStudentDashboard(1L)).thenReturn(Map.of("identity", Map.of("name", "Asha")));

        mockMvc.perform(get("/dashboard/student").accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.identity.name").value("Asha"));

        verify(dashboardService).getStudentDashboard(1L);
    }

    @Test
    void studentDashboardRejectsAdminIdentity() throws Exception {
        TestAuth.asAdmin();

        mockMvc.perform(get("/dashboard/student").accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isForbidden());

        verifyNoInteractions(dashboardService);
    }

    @Test
    void studentDashboardRejectsAnonymous() throws Exception {
        mockMvc.perform(get("/dashboard/student").accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isUnauthorized());

        verifyNoInteractions(dashboardService);
    }
}