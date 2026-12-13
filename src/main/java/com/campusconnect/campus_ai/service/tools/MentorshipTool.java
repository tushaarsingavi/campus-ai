package com.campusconnect.campus_ai.service.tools;

import com.campusconnect.campus_ai.entity.Student;
import com.campusconnect.campus_ai.service.MentorshipService;
import com.campusconnect.campus_ai.service.OllamaChatService;
import com.campusconnect.campus_ai.service.Tool;
import com.campusconnect.campus_ai.service.ToolResult;
import org.springframework.stereotype.Component;

import java.util.*;
import java.util.stream.Collectors;

/**
 * Tool for mentorship workflows: request, respond, view requests.
 * Triggers: "mentor", "mentorship", "request mentor", "my mentor"
 */
@Component
public class MentorshipTool implements Tool {

    private final MentorshipService mentorshipService;
    private final OllamaChatService chatService;

    public MentorshipTool(MentorshipService mentorshipService,
                          OllamaChatService chatService) {
        this.mentorshipService = mentorshipService;
        this.chatService = chatService;
    }

    @Override
    public String name() {
        return "mentorshipManager";
    }

    @Override
    public String[] triggers() {
        return new String[]{"mentor", "mentorship", "request mentor", "my mentor", "mentor request"};
    }

    @Override
    public boolean requiresAuth() {
        return true;
    }

    @Override
    public String description() {
        return "Request mentorship from alumni, view your requests, accept/reject/withdraw requests.";
    }

    @Override
    public int priority() {
        return 5;
    }

    @Override
    public Map<String, Object> extractParams(String intent) {
        Map<String, Object> params = new HashMap<>();
        String q = intent.toLowerCase(Locale.ROOT);

        if (q.contains("withdraw") || q.contains("cancel")) {
            params.put("action", "withdraw");
            Long requestId = extractNumberAfter(intent, "withdraw |cancel ");
            params.put("requestId", requestId);
        } else if (q.contains("accept") || q.contains("reject")) {
            params.put("action", "respond");
            boolean accept = q.contains("accept");
            params.put("accept", accept);
            Long requestId = extractNumberAfter(intent, "accept |reject ");
            params.put("requestId", requestId);
        } else if (q.contains("my mentor") || q.contains("my request")) {
            params.put("action", "myRequests");
        } else if (q.contains("mentor") && (q.contains("request") || q.contains("find") || q.contains("looking"))
                || q.contains("connect with") || q.contains("reach out") || q.contains("find a mentor")
                || q.matches(".*want to.*(?:mentor|connect).*") || q.contains("looking for a mentor")) {
            params.put("action", "request");
            Long alumniId = extractNumberAfter(intent, "mentor |alumni |mentorship |request ");
            String message = extractMessage(intent);
            params.put("alumniId", alumniId);
            params.put("message", message);
        } else {
            params.put("action", "myRequests");
        }
        return params;
    }

    @Override
    public ToolResult execute(Map<String, Object> params, Long userId) {
        String action = (String) params.get("action");

        if ("request".equals(action)) {
            String clarification = (String) params.get("clarification");
            if (clarification != null) {
                return ToolResult.clarification(clarification);
            }
            Long alumniId = (Long) params.get("alumniId");
            if (alumniId == null) {
                return ToolResult.clarification(
                        "Which alumni would you like to request mentorship from? " +
                        "Try: \"request mentor 5 with I want guidance on career growth\"");
            }
            String message = (String) params.get("message");
            try {
                var dto = mentorshipService.request(userId, alumniId, message);
                return ToolResult.success(
                        "Mentorship request sent (request #" + dto.id() + ")",
                        Map.of("requestId", dto.id(), "status", dto.status()));
            } catch (IllegalArgumentException e) {
                return ToolResult.error("Cannot request mentorship", e.getMessage());
            }
        }

        if ("respond".equals(action)) {
            Long requestId = (Long) params.get("requestId");
            Boolean accept = (Boolean) params.get("accept");
            if (requestId == null || accept == null) {
                return ToolResult.clarification(
                        "Specify request ID and action. Try: \"accept mentor request 3\" or \"reject mentor request 3\"");
            }
            try {
                var dto = mentorshipService.respond(requestId, userId, accept ? "ACCEPT" : "REJECT");
                return ToolResult.success(
                        "Mentorship request " + dto.status().toLowerCase() + " (request #" + dto.id() + ")",
                        Map.of("requestId", dto.id(), "status", dto.status()));
            } catch (IllegalArgumentException e) {
                return ToolResult.error("Cannot respond", e.getMessage());
            }
        }

        if ("withdraw".equals(action)) {
            Long requestId = (Long) params.get("requestId");
            if (requestId == null) {
                return ToolResult.clarification(
                        "Which request to withdraw? Try: \"withdraw mentor request 3\"");
            }
            try {
                var result = mentorshipService.withdraw(requestId, userId);
                return ToolResult.success("Mentorship request withdrawn.", result);
            } catch (IllegalArgumentException e) {
                return ToolResult.error("Cannot withdraw", e.getMessage());
            }
        }

        if ("myRequests".equals(action)) {
            var requests = mentorshipService.getMyRequests(userId, null);
            if (requests.isEmpty()) {
                return ToolResult.success(
                        "You have no mentorship requests yet. " +
                        "Try: \"request mentor 5 with I want guidance on career growth\"",
                        Map.of());
            }
            StringBuilder sb = new StringBuilder("Your mentorship requests:\n");
            for (var r : requests) {
                sb.append("  - #").append(r.id()).append(" ")
                        .append(r.alumniId()).append(" — ").append(r.status());
                if (r.message() != null && !r.message().isBlank()) {
                    sb.append(" (").append(r.message()).append(")");
                }
                sb.append("\n");
            }
            return ToolResult.success(sb.toString(), Map.of("count", requests.size()));
        }

        return ToolResult.error("Unknown mentorship action", "Action: " + action);
    }

    private Long extractNumberAfter(String text, String pattern) {
        String[] parts = pattern.split("\\|");
        String lower = text.toLowerCase(Locale.ROOT);
        for (String pat : parts) {
            String p = pat.trim();
            int idx = lower.indexOf(p);
            if (idx >= 0) {
                String rest = text.substring(idx + p.length()).trim();
                java.util.regex.Matcher m = java.util.regex.Pattern.compile("\\d+").matcher(rest);
                if (m.find()) {
                    try {
                        return Long.parseLong(m.group());
                    } catch (NumberFormatException ignored) {}
                }
            }
        }
        return null;
    }

    private static String extractMessage(String intent) {
        String q = intent.toLowerCase(Locale.ROOT);
        String[] patterns = {" with ", " message ", " saying "};
        for (String pat : patterns) {
            int idx = q.indexOf(pat);
            if (idx >= 0) {
                return intent.substring(idx + pat.length()).trim();
            }
        }
        return null;
    }
}