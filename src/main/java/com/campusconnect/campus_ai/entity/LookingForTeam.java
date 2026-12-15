package com.campusconnect.campus_ai.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/**
 * A student's public post looking for teammates for a hackathon/event.
 * Visible to all students; others can apply to join their team.
 */
@Entity
@Table(name = "looking_for_team")
public class LookingForTeam {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** The student who posted this request. */
    @ManyToOne(optional = false)
    @JoinColumn(name = "student_id")
    private Student student;

    /** Optional: link to an event (hackathon, ideathon, etc.) */
    @ManyToOne
    @JoinColumn(name = "event_id")
    private Event event;

    /** Event name (denormalized for display when event is null or for quick filtering) */
    private String eventName;

    /** What they're looking for — free text description */
    @Column(columnDefinition = "TEXT")
    private String requirement;

    /** Comma-separated skills they need, e.g. "React, Tailwind, Figma" */
    private String skills;

    /** Branch/major of the poster (denormalized for filtering) */
    private String branch;

    /** Year of study (1-4) */
    private Integer year;

    /** Status: OPEN, CLOSED, FILLED */
    private String status = "OPEN";

    /** Team size they're looking for (including themselves) */
    private Integer teamSize = 4;

    /** Unique team code for joining the team (e.g., TEAM-ABC123) */
    @Column(name = "team_code", unique = true, nullable = true)
    private String teamCode;

    private LocalDateTime createdAt = LocalDateTime.now();
    private LocalDateTime updatedAt = LocalDateTime.now();

    public LookingForTeam() {}

    public LookingForTeam(Student student, Event event, String eventName,
                          String requirement, String skills, String branch,
                          Integer year, Integer teamSize) {
        this.student = student;
        this.event = event;
        this.eventName = eventName;
        this.requirement = requirement;
        this.skills = skills;
        this.branch = branch;
        this.year = year;
        this.teamSize = teamSize;
    }

    public Long getId() { return id; }
    public Student getStudent() { return student; }
    public Event getEvent() { return event; }
    public String getEventName() { return eventName; }
    public String getRequirement() { return requirement; }
    public String getSkills() { return skills; }
    public String getBranch() { return branch; }
    public Integer getYear() { return year; }
    public String getStatus() { return status; }
    public Integer getTeamSize() { return teamSize; }
    public String getTeamCode() { return teamCode; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }

    public void setStudent(Student student) { this.student = student; }
    public void setEvent(Event event) { this.event = event; }
    public void setEventName(String eventName) { this.eventName = eventName; }
    public void setRequirement(String requirement) { this.requirement = requirement; }
    public void setSkills(String skills) { this.skills = skills; }
    public void setBranch(String branch) { this.branch = branch; }
    public void setYear(Integer year) { this.year = year; }
    public void setStatus(String status) { this.status = status; }
    public void setTeamSize(Integer teamSize) { this.teamSize = teamSize; }
    public void setTeamCode(String teamCode) { this.teamCode = teamCode; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}