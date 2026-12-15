package com.campusconnect.campus_ai.controller;

import com.campusconnect.campus_ai.entity.Event;
import com.campusconnect.campus_ai.service.EventService;
import com.campusconnect.campus_ai.service.AuthContext;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/events")

public class EventController {

    private final EventService service;

    public EventController(EventService service) {
        this.service = service;
    }

    @PostMapping
    public ResponseEntity<Event> create(
            @RequestBody Map<String, Object> body) {
        Long userId = AuthContext.idOrNull();
        String title = getString(body, "title");
        String type = getString(body, "type");
        LocalDate eventDate = getLocalDate(body, "eventDate");
        LocalTime startTime = getLocalTime(body, "startTime");
        LocalTime endTime = getLocalTime(body, "endTime");
        String description = getString(body, "description");
        String location = getString(body, "location");
        Boolean isOnline = getBoolean(body, "isOnline");
        String meetingLink = getString(body, "meetingLink");
        String registrationLink = getString(body, "registrationLink");
        Integer maxParticipants = getInteger(body, "maxParticipants");
        String organizerName = getString(body, "organizerName");
        String contactEmail = getString(body, "contactEmail");
        LocalDate registrationDeadline = getLocalDate(body, "registrationDeadline");

        if (userId == null) {
            throw new IllegalArgumentException("User ID required to create event");
        }

        Event event = service.createEvent(userId, title, type, eventDate, startTime, endTime,
                description, location, isOnline, meetingLink, registrationLink, maxParticipants,
                organizerName, contactEmail, registrationDeadline);
        return ResponseEntity.ok(event);
    }

    private String getString(Map<String, Object> body, String key) {
        if (body != null && body.get(key) instanceof String) {
            String v = (String) body.get(key);
            return v.isBlank() ? null : v.trim();
        }
        return null;
    }

    private LocalDate getLocalDate(Map<String, Object> body, String key) {
        String s = getString(body, key);
        if (s != null) {
            try { return LocalDate.parse(s); } catch (Exception e) { throw new IllegalArgumentException("Invalid " + key + ", expected YYYY-MM-DD"); }
        }
        return null;
    }

    private LocalTime getLocalTime(Map<String, Object> body, String key) {
        String s = getString(body, key);
        if (s != null) {
            try { return LocalTime.parse(s); } catch (Exception e) { throw new IllegalArgumentException("Invalid " + key + ", expected HH:mm"); }
        }
        return null;
    }

    private Boolean getBoolean(Map<String, Object> body, String key) {
        if (body != null && body.get(key) instanceof Boolean) {
            return (Boolean) body.get(key);
        }
        if (body != null && body.get(key) instanceof String) {
            return Boolean.valueOf((String) body.get(key));
        }
        return null;
    }

    private Integer getInteger(Map<String, Object> body, String key) {
        if (body != null && body.get(key) instanceof Number) {
            return ((Number) body.get(key)).intValue();
        }
        if (body != null && body.get(key) instanceof String) {
            try { return Integer.valueOf((String) body.get(key)); } catch (Exception ignored) {}
        }
        return null;
    }

    // GET /events?type=HACKATHON&upcoming=true&q=search
    @GetMapping
    public List<Event> search(
            @RequestParam(required = false) String type,
            @RequestParam(required = false) Boolean upcoming,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String date
    ) {
        return service.search(type, upcoming, q, date);
    }

    /** GET /events/{id} — a single event, for detail views and card deep links. */
    @GetMapping("/{id}")
    public Event getOne(@PathVariable Long id) {
        return service.getEvent(id);
    }

    /** GET /events/upcoming — upcoming approved events only. */
    @GetMapping("/upcoming")
    public List<Event> getUpcoming() {
        return service.search(null, true, null, null);
    }

    /** GET /events/past — past approved events only. */
    @GetMapping("/past")
    public List<Event> getPast() {
        LocalDate today = LocalDate.now();
        return service.search(null, false, null, null).stream()
                .filter(e -> e.getEventDate() != null && e.getEventDate().isBefore(today))
                .toList();
    }
}