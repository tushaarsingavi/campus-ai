package com.campusconnect.campus_ai.controller;

import com.campusconnect.campus_ai.service.AuthContext;
import com.campusconnect.campus_ai.service.LookingForTeamService;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/team-requests")
public class LookingForTeamController {

    private final LookingForTeamService service;

    public LookingForTeamController(LookingForTeamService service) {
        this.service = service;
    }

    /**
     * POST /team-requests
     * Body: { eventId?, eventName, requirement, skills, teamSize }
     * Creates a "looking for team" post for the authenticated student.
     */
    @PostMapping
    public LookingForTeamService.PostDto create(@RequestBody Map<String, Object> body) {
        Long studentId = AuthContext.id();

        Long eventId = null;
        if (body.get("eventId") instanceof Number n) eventId = n.longValue();
        else if (body.get("eventId") instanceof String s && !s.isBlank()) eventId = Long.valueOf(s.trim());

        String eventName = (String) body.get("eventName");
        String requirement = (String) body.get("requirement");
        String skills = (String) body.get("skills");
        Integer teamSize = body.get("teamSize") instanceof Number n ? n.intValue() : null;

        LookingForTeamService.CreateRequest req = new LookingForTeamService.CreateRequest(
                eventId, eventName, requirement, skills, teamSize
        );

        return service.create(studentId, req);
    }

    /**
     * GET /team-requests
     * Query: ?search=&eventId=&status=OPEN
     * Lists all open team requests with optional search filter.
     */
    @GetMapping
    public List<LookingForTeamService.PostDto> list(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Long eventId) {

        if (eventId != null) {
            return service.listByEvent(eventId);
        }
        if (search != null && !search.trim().isEmpty()) {
            return service.search(search.trim());
        }
        return service.listOpen();
    }

    /**
     * GET /team-requests/mine
     * Lists the authenticated student's own posts.
     */
    @GetMapping("/mine")
    public List<LookingForTeamService.PostDto> getMyPosts() {
        Long studentId = AuthContext.id();
        return service.getMyPosts(studentId);
    }

    /**
     * GET /team-requests/{id}
     * Gets a single post by ID.
     */
    @GetMapping("/{id}")
    public LookingForTeamService.PostDto getById(@PathVariable Long id) {
        return service.getById(id);
    }

    /**
     * POST /team-requests/{id}/close
     * Closes the authenticated student's own post.
     */
    @PostMapping("/{id}/close")
    public void close(@PathVariable Long id) {
        Long studentId = AuthContext.id();
        service.closePost(studentId, id);
    }

    /**
     * DELETE /team-requests/{id}
     * Deletes the authenticated student's own post.
     */
    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        Long studentId = AuthContext.id();
        service.deletePost(studentId, id);
    }

    /**
     * POST /team-requests/{id}/apply
     * Body: { message? }
     * Student applies to join a team.
     */
    @PostMapping("/{id}/apply")
    public LookingForTeamService.ApplyResponse apply(@PathVariable Long id, @RequestBody(required = false) Map<String, Object> body) {
        Long studentId = AuthContext.id();
        String message = body != null && body.get("message") instanceof String s ? s.trim() : null;
        LookingForTeamService.ApplyRequest req = new LookingForTeamService.ApplyRequest(message);
        return service.apply(studentId, id, req);
    }

    /**
     * GET /team-requests/{id}/applications
     * Lists applications for a post (post author only).
     */
    @GetMapping("/{id}/applications")
    public List<LookingForTeamService.ApplicationDto> getApplications(@PathVariable Long id) {
        Long studentId = AuthContext.id();
        return service.getApplicationsForPost(studentId, id);
    }

    /**
     * GET /team-requests/applications/mine
     * Lists the authenticated student's applications.
     */
    @GetMapping("/applications/mine")
    public List<LookingForTeamService.ApplicationDto> getMyApplications() {
        Long studentId = AuthContext.id();
        return service.getMyApplications(studentId);
    }

    /**
     * POST /team-requests/applications/{applicationId}/status
     * Body: { status } - ACCEPTED, REJECTED, WITHDRAWN
     * Post author updates application status.
     */
    @PostMapping("/applications/{applicationId}/status")
    public void updateApplicationStatus(@PathVariable Long applicationId, @RequestBody Map<String, Object> body) {
        Long studentId = AuthContext.id();
        String status = (String) body.get("status");
        LookingForTeamService.UpdateApplicationStatusRequest req = new LookingForTeamService.UpdateApplicationStatusRequest(status);
        service.updateApplicationStatus(studentId, applicationId, req);
    }

    /**
     * POST /team-requests/applications/{applicationId}/withdraw
     * Applying student withdraws their application.
     */
    @PostMapping("/applications/{applicationId}/withdraw")
    public void withdrawApplication(@PathVariable Long applicationId) {
        Long studentId = AuthContext.id();
        service.withdrawApplication(studentId, applicationId);
    }
}