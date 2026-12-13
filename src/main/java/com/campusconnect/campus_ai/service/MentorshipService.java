package com.campusconnect.campus_ai.service;

import com.campusconnect.campus_ai.entity.MentorshipRequest;
import com.campusconnect.campus_ai.entity.Student;
import com.campusconnect.campus_ai.repository.MentorshipRequestRepository;
import com.campusconnect.campus_ai.repository.StudentRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class MentorshipService {

    private final MentorshipRequestRepository requestRepository;
    private final StudentRepository studentRepository;
    private final NotificationService notificationService;

    public MentorshipService(MentorshipRequestRepository requestRepository,
                             StudentRepository studentRepository,
                             NotificationService notificationService) {
        this.requestRepository = requestRepository;
        this.studentRepository = studentRepository;
        this.notificationService = notificationService;
    }

    public MentorshipDto request(Long studentId, Long alumniId, String message) {
        if (studentId == null || alumniId == null) throw new IllegalArgumentException("studentId and alumniId required");
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new IllegalArgumentException("Student not found: " + studentId));
        // Since we removed Alumni entity, we'll just accept any valid alumniId
        String msg = message != null ? message.trim() : null;
        if (msg != null && msg.length() > 2000) throw new IllegalArgumentException("Message too long (max 2000)");
        var existing = requestRepository.findByStudentIdAndAlumniId(studentId, alumniId);
        if (existing.isPresent()) {
            String st = existing.get().getStatus();
            if ("PENDING".equals(st)) return toDto(existing.get());
            if ("ACCEPTED".equals(st)) throw new IllegalArgumentException("Already connected for mentorship");
            // REJECTED -> reset to PENDING
            existing.get().setStatus("PENDING");
            if (msg != null) existing.get().setMessage(msg);
            var saved = requestRepository.save(existing.get());
            return toDto(saved);
        }
        MentorshipRequest req = new MentorshipRequest(student, null, msg);
        req = requestRepository.save(req);
        return toDto(req);
    }

    public MentorshipDto respond(Long requestId, Long actorStudentId, String action) {
        if (requestId == null || actorStudentId == null || action == null)
            throw new IllegalArgumentException("requestId, actor and action required");
        MentorshipRequest req = requestRepository.findById(requestId)
                .orElseThrow(() -> new IllegalArgumentException("Mentorship request not found: " + requestId));
        if (!req.getStudent().getId().equals(actorStudentId)) {
            throw new IllegalArgumentException("Not your mentorship request");
        }
        if (!"PENDING".equals(req.getStatus())) throw new IllegalArgumentException("Request already " + req.getStatus().toLowerCase());
        String act = action.trim().toUpperCase();
        if (!act.equals("ACCEPT") && !act.equals("REJECT") && !act.equals("ACCEPTED") && !act.equals("REJECTED") && !act.equals("CANCEL")) {
            throw new IllegalArgumentException("Action must be ACCEPT or REJECT");
        }
        boolean accept = act.startsWith("ACCEPT");
        boolean cancel = act.equals("CANCEL");
        if (cancel) {
            requestRepository.delete(req);
            return new MentorshipDto(req.getId(), req.getStudent().getId(), req.getStudent().getName(), req.getAlumniId(), null, "WITHDRAWN", req.getMessage(), req.getCreatedAt() != null ? req.getCreatedAt().toString() : null);
        }
        req.setStatus(accept ? "ACCEPTED" : "REJECTED");
        req = requestRepository.save(req);
        try {
            if (accept) {
                notificationService.notify(req.getStudent().getId(), "MENTORSHIP", "Mentorship accepted",
                        "Your mentorship request was accepted", "MENTORSHIP", req.getId());
            }
        } catch (Exception ignored) {}
        return toDto(req);
    }

    public Map<String, Object> withdraw(Long requestId, Long actorStudentId) {
        MentorshipRequest req = requestRepository.findById(requestId)
                .orElseThrow(() -> new IllegalArgumentException("Mentorship request not found: " + requestId));
        if (!req.getStudent().getId().equals(actorStudentId)) throw new IllegalArgumentException("Not your mentorship request");
        if (!"PENDING".equals(req.getStatus())) throw new IllegalArgumentException("Request already " + req.getStatus().toLowerCase());
        requestRepository.delete(req);
        return Map.of("id", requestId, "status", "withdrawn");
    }

    public List<MentorshipDto> getMyRequests(Long studentId, String status) {
        studentRepository.findById(studentId).orElseThrow(() -> new IllegalArgumentException("Student not found: " + studentId));
        List<MentorshipRequest> list;
        if (status != null && !status.isBlank()) {
            list = requestRepository.findByStudentIdAndStatusOrderByCreatedAtDesc(studentId, status.trim().toUpperCase());
        } else {
            list = requestRepository.findByStudentIdOrderByCreatedAtDesc(studentId);
        }
        return list.stream().map(this::toDto).collect(Collectors.toList());
    }


    public record MentorshipDto(Long id, Long studentId, String studentName, Long alumniId, String alumniName, String status, String message, String createdAt) {}

    private MentorshipDto toDto(MentorshipRequest r) {
        return new MentorshipDto(r.getId(),
                r.getStudent() != null ? r.getStudent().getId() : null,
                r.getStudent() != null ? r.getStudent().getName() : null,
                r.getAlumniId(), null,
                r.getStatus(), r.getMessage(),
                r.getCreatedAt() != null ? r.getCreatedAt().toString() : null);
    }
}
