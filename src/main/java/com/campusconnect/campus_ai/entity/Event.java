package com.campusconnect.campus_ai.entity;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalTime;

@Entity
@Table(name = "event")
public class Event {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String title;
    private String type; // HACKATHON, WORKSHOP, SEMINAR, NETWORKING, PLACEMENT

    private LocalDate eventDate;
    private LocalTime startTime;
    private LocalTime endTime;

    @Column(columnDefinition = "TEXT")
    private String description;

    private String location;
    @Column(nullable = false, columnDefinition = "boolean default false")
    private boolean isOnline = false;
    private String meetingLink;
    private String registrationLink;
    private Integer maxParticipants;

    private String organizerName;
    private String contactEmail;

    @Column(nullable = false, columnDefinition = "boolean default false")
    private boolean hidden = false;

    private LocalDate registrationDeadline;

    public Event() {}

    public Event(String title, String type, LocalDate eventDate, String description, String location) {
        this.title = title;
        this.type = type;
        this.eventDate = eventDate;
        this.description = description;
        this.location = location;
    }

    public Long getId() { return id; }
    public String getTitle() { return title; }
    public String getType() { return type; }
    public LocalDate getEventDate() { return eventDate; }
    public LocalTime getStartTime() { return startTime; }
    public LocalTime getEndTime() { return endTime; }
    public String getDescription() { return description; }
    public String getLocation() { return location; }
    public boolean isOnline() { return isOnline; }
    public String getMeetingLink() { return meetingLink; }
    public String getRegistrationLink() { return registrationLink; }
    public Integer getMaxParticipants() { return maxParticipants; }
    public String getOrganizerName() { return organizerName; }
    public String getContactEmail() { return contactEmail; }
    public boolean isHidden() { return hidden; }
    public LocalDate getRegistrationDeadline() { return registrationDeadline; }

    public void setTitle(String title) { this.title = title; }
    public void setType(String type) { this.type = type; }
    public void setEventDate(LocalDate eventDate) { this.eventDate = eventDate; }
    public void setStartTime(LocalTime startTime) { this.startTime = startTime; }
    public void setEndTime(LocalTime endTime) { this.endTime = endTime; }
    public void setDescription(String description) { this.description = description; }
    public void setLocation(String location) { this.location = location; }
    public void setOnline(boolean online) { isOnline = online; }
    public void setMeetingLink(String meetingLink) { this.meetingLink = meetingLink; }
    public void setRegistrationLink(String registrationLink) { this.registrationLink = registrationLink; }
    public void setMaxParticipants(Integer maxParticipants) { this.maxParticipants = maxParticipants; }
    public void setOrganizerName(String organizerName) { this.organizerName = organizerName; }
    public void setContactEmail(String contactEmail) { this.contactEmail = contactEmail; }
    public void setHidden(boolean hidden) { this.hidden = hidden; }
    public void setRegistrationDeadline(LocalDate registrationDeadline) { this.registrationDeadline = registrationDeadline; }
}
