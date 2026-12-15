package com.campusconnect.campus_ai.service;

import com.campusconnect.campus_ai.entity.Event;
import com.campusconnect.campus_ai.entity.LookingForTeam;
import com.campusconnect.campus_ai.entity.Student;
import com.campusconnect.campus_ai.entity.Team;
import com.campusconnect.campus_ai.entity.TeamApplication;
import com.campusconnect.campus_ai.repository.EventRepository;
import com.campusconnect.campus_ai.repository.LookingForTeamRepository;
import com.campusconnect.campus_ai.repository.StudentRepository;
import com.campusconnect.campus_ai.repository.TeamApplicationRepository;
import com.campusconnect.campus_ai.repository.TeamRepository;
import com.campusconnect.campus_ai.service.NotificationService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Random;
import java.util.stream.Collectors;

@Service
public class LookingForTeamService {

    private final LookingForTeamRepository repository;
    private final StudentRepository studentRepository;
    private final EventRepository eventRepository;
    private final TeamApplicationRepository teamApplicationRepository;
    private final TeamRepository teamRepository;
    private final NotificationService notificationService;

    public LookingForTeamService(LookingForTeamRepository repository,
                                  StudentRepository studentRepository,
                                  EventRepository eventRepository,
                                  TeamApplicationRepository teamApplicationRepository,
                                  TeamRepository teamRepository,
                                  NotificationService notificationService) {
        this.repository = repository;
        this.studentRepository = studentRepository;
        this.eventRepository = eventRepository;
        this.teamApplicationRepository = teamApplicationRepository;
        this.teamRepository = teamRepository;
        this.notificationService = notificationService;
    }

    /** Generate a unique team code like TEAM-ABC123 */
    private String generateTeamCode() {
        String chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
        Random random = new Random();
        StringBuilder sb = new StringBuilder("TEAM-");
        for (int i = 0; i < 6; i++) {
            sb.append(chars.charAt(random.nextInt(chars.length())));
        }
        return sb.toString();
    }

    // ——— DTOs ———

    public record PostDto(
            Long id,
            Long studentId,
            String studentName,
            String studentBranch,
            Integer studentYear,
            Long eventId,
            String eventName,
            String eventType,
            String requirement,
            String skills,
            String status,
            Integer teamSize,
            Integer applicantsCount,
            String teamCode,
            String createdAt,
            String updatedAt
    ) {}

    public record CreateRequest(
            Long eventId,
            String eventName,
            String requirement,
            String skills,
            Integer teamSize
    ) {}

    // ——— 1. Create ———

    @Transactional
    public PostDto create(Long studentId, CreateRequest req) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Student not found: " + studentId));

        Event event = null;
        String eventName = req.eventName();
        String eventType = null;

        if (req.eventId() != null) {
            event = eventRepository.findById(req.eventId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found: " + req.eventId()));
            eventName = event.getTitle();
            eventType = event.getType();
        }

        if (req.requirement() == null || req.requirement().trim().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Requirement is required");
        }

        // Generate unique team code
        String teamCode;
        do {
            teamCode = generateTeamCode();
        } while (repository.existsByTeamCode(teamCode));

        LookingForTeam post = new LookingForTeam();
        post.setStudent(student);
        post.setEvent(event);
        post.setEventName(eventName);
        post.setRequirement(req.requirement().trim());
        post.setSkills(req.skills() != null ? req.skills().trim() : null);
        post.setBranch(student.getBranch());
        post.setYear(student.getYear());
        post.setTeamSize(req.teamSize() != null ? req.teamSize() : 4);
        post.setStatus("OPEN");
        post.setTeamCode(teamCode);

        post = repository.save(post);
        return toDto(post);
    }

    // ——— 2. List all open ———

    public List<PostDto> listOpen() {
        return repository.findByStatus("OPEN").stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    // ——— 3. List by event ———

    public List<PostDto> listByEvent(Long eventId) {
        return repository.findOpenByEventId(eventId).stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    // ——— 4. Search ———

    public List<PostDto> search(String query) {
        if (query == null || query.trim().isEmpty()) {
            return listOpen();
        }
        return repository.search(query.trim()).stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    // ——— 5. My posts ———

    public List<PostDto> getMyPosts(Long studentId) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Student not found: " + studentId));
        return repository.findByStudentOrderByCreatedAtDesc(student).stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    // ——— 6. Get single ———

    public PostDto getById(Long id) {
        LookingForTeam post = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Post not found: " + id));
        return toDto(post);
    }

    // ——— 7. Close/Delete own post ———

    @Transactional
    public void closePost(Long studentId, Long postId) {
        LookingForTeam post = repository.findByIdAndStudent(postId, studentRepository.findById(studentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Student not found: " + studentId)))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Post not found or not yours: " + postId));
        post.setStatus("CLOSED");
        post.setUpdatedAt(LocalDateTime.now());
        repository.save(post);
    }

    @Transactional
    public void deletePost(Long studentId, Long postId) {
        LookingForTeam post = repository.findByIdAndStudent(postId, studentRepository.findById(studentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Student not found: " + studentId)))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Post not found or not yours: " + postId));
        repository.delete(post);
    }

    // ——— Helper ———

    private PostDto toDto(LookingForTeam p) {
        Integer applicantsCount = (int) teamApplicationRepository.countByPostIdAndStatus(p.getId(), "APPLIED");
        return new PostDto(
                p.getId(),
                p.getStudent().getId(),
                p.getStudent().getName(),
                p.getStudent().getBranch(),
                p.getStudent().getYear(),
                p.getEvent() != null ? p.getEvent().getId() : null,
                p.getEventName(),
                p.getEvent() != null ? p.getEvent().getType() : null,
                p.getRequirement(),
                p.getSkills(),
                p.getStatus(),
                p.getTeamSize(),
                applicantsCount,
                p.getTeamCode(),
                p.getCreatedAt() != null ? p.getCreatedAt().toString() : null,
                p.getUpdatedAt() != null ? p.getUpdatedAt().toString() : null
        );
    }

    // ——— 8. Apply to a team request ———

    public record ApplyRequest(String message) {}

    public record ApplyResponse(Long applicationId, String status, String message) {}

    @Transactional
    public ApplyResponse apply(Long studentId, Long postId, ApplyRequest req) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Student not found: " + studentId));

        LookingForTeam post = repository.findById(postId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Post not found: " + postId));

        if (!"OPEN".equals(post.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This team request is no longer accepting applications");
        }

        // Check if student is the post author
        if (post.getStudent().getId().equals(studentId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You cannot apply to your own team request");
        }

        // Check if already applied
        Optional<TeamApplication> existing = teamApplicationRepository.findByPostIdAndStudentId(postId, studentId);
        if (existing.isPresent()) {
            TeamApplication app = existing.get();
            throw new ResponseStatusException(HttpStatus.CONFLICT, "You have already applied to this team request (status: " + app.getStatus() + ")");
        }

        // Check team capacity
        long currentApplicants = teamApplicationRepository.countByPostIdAndStatus(postId, "APPLIED");
        if (currentApplicants >= post.getTeamSize() - 1) { // -1 because the poster is already one member
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This team is already full");
        }

        TeamApplication application = new TeamApplication(post, student, req.message() != null ? req.message().trim() : null);
        application = teamApplicationRepository.save(application);

        // Notify post author
        String eventDisplayName = post.getEventName() != null ? post.getEventName() : "an event";
        notificationService.notifyOther(
                post.getStudent().getId(),
                studentId,
                "TEAM_APPLICATION",
                "New team application",
                student.getName() + " applied to your team request for " + eventDisplayName,
                "TEAM_REQUEST",
                post.getId()
        );

        return new ApplyResponse(application.getId(), application.getStatus(), "Application submitted successfully");
    }

    // ——— 9. Get applications for a post (post author only) ———

    public record ApplicationDto(
            Long id,
            Long studentId,
            String studentName,
            String studentBranch,
            Integer studentYear,
            String studentSkills,
            String status,
            String message,
            String createdAt,
            Long postId,
            String postTitle,
            String eventName,
            String postAuthorName,
            String postAuthorBranch,
            Integer postAuthorYear,
            String teamCode
    ) {}

    public List<ApplicationDto> getApplicationsForPost(Long studentId, Long postId) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Student not found: " + studentId));

        LookingForTeam post = repository.findById(postId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Post not found: " + postId));

        // Only post author can see applications
        if (!post.getStudent().getId().equals(studentId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only view applications for your own posts");
        }

        return teamApplicationRepository.findByPostIdOrderByCreatedAtDesc(postId).stream()
                .map(this::toApplicationDto)
                .collect(Collectors.toList());
    }

    // ——— 10. Get my applications (for the applying student) ———

    public List<ApplicationDto> getMyApplications(Long studentId) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Student not found: " + studentId));

        return teamApplicationRepository.findByStudentIdOrderByCreatedAtDesc(studentId).stream()
                .map(this::toApplicationDto)
                .collect(Collectors.toList());
    }

    private ApplicationDto toApplicationDto(TeamApplication app) {
        Student s = app.getStudent();
        LookingForTeam post = app.getPost();
        Student postAuthor = post.getStudent();
        return new ApplicationDto(
                app.getId(),
                s.getId(),
                s.getName(),
                s.getBranch(),
                s.getYear(),
                s.getSkills(),
                app.getStatus(),
                app.getMessage(),
                app.getCreatedAt() != null ? app.getCreatedAt().toString() : null,
                post.getId(),
                post.getRequirement(),
                post.getEventName(),
                postAuthor.getName(),
                postAuthor.getBranch(),
                postAuthor.getYear(),
                post.getTeamCode()
        );
    }

    // ——— 11. Update application status (post author only) ———

    public record UpdateApplicationStatusRequest(String status) {}

    @Transactional
    public void updateApplicationStatus(Long studentId, Long applicationId, UpdateApplicationStatusRequest req) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Student not found: " + studentId));

        TeamApplication application = teamApplicationRepository.findById(applicationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Application not found: " + applicationId));

        // Only post author can update application status
        if (!application.getPost().getStudent().getId().equals(studentId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only update applications for your own posts");
        }

        String newStatus = req.status();
        if (!List.of("ACCEPTED", "REJECTED", "WITHDRAWN").contains(newStatus)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid status: " + newStatus);
        }

        // If accepting, check team capacity
        if ("ACCEPTED".equals(newStatus)) {
            long acceptedCount = teamApplicationRepository.countByPostIdAndStatus(application.getPost().getId(), "ACCEPTED");
            if (acceptedCount >= application.getPost().getTeamSize() - 1) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Team is already full");
            }
        }

        application.setStatus(newStatus);
        teamApplicationRepository.save(application);

        // If application was accepted, create or update Team with the team code from the post
        if ("ACCEPTED".equals(newStatus)) {
            createOrUpdateTeamFromPost(application.getPost());
        }

        // Notify applicant of status change
        String eventDisplayName = application.getPost().getEventName() != null ? application.getPost().getEventName() : "an event";
        String statusText = "ACCEPTED".equals(newStatus) ? "accepted" : "rejected";
        notificationService.notifyOther(
                application.getStudent().getId(),
                studentId,
                "TEAM_APPLICATION_UPDATE",
                "Application " + statusText,
                "Your application to " + application.getPost().getStudent().getName() + "'s team for " + eventDisplayName + " was " + statusText,
                "TEAM_REQUEST",
                application.getPost().getId()
        );
    }

    // ——— 12. Withdraw my application (applying student) ———

    @Transactional
    public void withdrawApplication(Long studentId, Long applicationId) {
        TeamApplication application = teamApplicationRepository.findById(applicationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Application not found: " + applicationId));

        if (!application.getStudent().getId().equals(studentId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only withdraw your own applications");
        }

        if (!"APPLIED".equals(application.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Can only withdraw pending applications");
        }

        application.setStatus("WITHDRAWN");
        teamApplicationRepository.save(application);
    }

    /**
     * Creates or updates a Team entity from a LookingForTeam post when applications are accepted.
     * Uses the teamCode from the post as the team's join code.
     */
    @Transactional
    protected void createOrUpdateTeamFromPost(LookingForTeam post) {
        // Find existing team for this post (by teamCode and eventId)
        Team team = null;
        Long eventId = post.getEvent() != null ? post.getEvent().getId() : null;
        if (eventId != null && post.getTeamCode() != null) {
            team = teamRepository.findByCodeAndEventId(post.getTeamCode(), eventId).orElse(null);
        }

        if (team == null) {
            // Create new team
            team = new Team();
            team.setName(post.getStudent().getName() + "'s Team");
            team.setDescription(post.getRequirement());
            team.setMaxMembers(post.getTeamSize());
            team.setCurrentMembers(1); // Start with the post author
            team.setStatus("FORMING");
            team.setFormedAt(LocalDateTime.now());
            team.setEventId(eventId);
            team.setCode(post.getTeamCode());
            team.setCreatedAt(LocalDateTime.now());
            team.setUpdatedAt(LocalDateTime.now());
            team = teamRepository.save(team);
        }

        // Update post status to FILLED if team is full
        long acceptedCount = teamApplicationRepository.countByPostIdAndStatus(post.getId(), "ACCEPTED");
        if (acceptedCount >= post.getTeamSize() - 1) {
            post.setStatus("FILLED");
            post.setUpdatedAt(LocalDateTime.now());
            repository.save(post);
        }
    }
}