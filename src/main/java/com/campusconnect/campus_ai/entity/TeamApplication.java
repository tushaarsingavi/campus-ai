package com.campusconnect.campus_ai.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/**
 * A student's application to join a team (LookingForTeam post).
 * Created when a student clicks "Apply" on an open team request.
 */
@Entity
@Table(name = "team_application", uniqueConstraints = {
        @UniqueConstraint(columnNames = {"post_id", "student_id"})
})
public class TeamApplication {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** The team request post this application is for. */
    @ManyToOne(optional = false)
    @JoinColumn(name = "post_id")
    private LookingForTeam post;

    /** The student applying to join the team. */
    @ManyToOne(optional = false)
    @JoinColumn(name = "student_id")
    private Student student;

    /** Status: APPLIED, ACCEPTED, REJECTED, WITHDRAWN */
    private String status = "APPLIED";

    /** Optional message from the applicant */
    @Column(columnDefinition = "TEXT")
    private String message;

    private LocalDateTime createdAt = LocalDateTime.now();
    private LocalDateTime updatedAt = LocalDateTime.now();

    public TeamApplication() {}

    public TeamApplication(LookingForTeam post, Student student, String message) {
        this.post = post;
        this.student = student;
        this.message = message;
        this.status = "APPLIED";
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public LookingForTeam getPost() { return post; }
    public Student getStudent() { return student; }
    public String getStatus() { return status; }
    public String getMessage() { return message; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }

    public void setPost(LookingForTeam post) { this.post = post; }
    public void setStudent(Student student) { this.student = student; }
    public void setStatus(String status) { this.status = status; this.updatedAt = LocalDateTime.now(); }
    public void setMessage(String message) { this.message = message; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}