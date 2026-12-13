package com.campusconnect.campus_ai.service.tools;

import com.campusconnect.campus_ai.service.MentorshipService;
import com.campusconnect.campus_ai.service.OllamaChatService;
import com.campusconnect.campus_ai.service.ToolResult;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import java.lang.reflect.Field;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class MentorshipToolTest {

    private MentorshipService mentorshipService;
    private OllamaChatService chatService;
    private MentorshipTool tool;

    @BeforeEach
    void setUp() {
        mentorshipService = mock(MentorshipService.class);
        chatService = mock(OllamaChatService.class);
        tool = new MentorshipTool(mentorshipService, chatService);
    }

    @Test
    void extractParams_withNumericId_extractsIdAndMessage() {
        var params = tool.extractParams("request mentor 5 with guidance on career growth");

        assertEquals("request", params.get("action"));
        assertEquals(5L, params.get("alumniId"));
        assertEquals("guidance on career growth", params.get("message"));
    }

    @Test
    void extractParams_withAcceptAction_extractsRequestId() {
        var params = tool.extractParams("accept mentor request 3");

        assertEquals("respond", params.get("action"));
        assertEquals(true, params.get("accept"));
        assertEquals(3L, params.get("requestId"));
    }

    @Test
    void extractParams_withWithdrawAction_extractsRequestId() {
        var params = tool.extractParams("withdraw mentor request 7");

        assertEquals("withdraw", params.get("action"));
        assertEquals(7L, params.get("requestId"));
    }

    @Test
    void extractParams_withMyRequestsAction() {
        var params = tool.extractParams("my mentor requests");

        assertEquals("myRequests", params.get("action"));
        assertNull(params.get("alumniId"));
        assertNull(params.get("message"));
    }

    @Test
    void execute_withClarification_returnsClarificationResult() {
        Map<String, Object> params = new HashMap<>();
        params.put("action", "request");
        params.put("clarification", "I couldn't find an alumnus named 'Unknown'");

        ToolResult result = tool.execute(params, 1L);

        assertTrue(result.isClarification());
        assertEquals("I couldn't find an alumnus named 'Unknown'", result.text());
        verifyNoInteractions(mentorshipService);
    }

    @Test
    void execute_request_withoutAlumniId_returnsClarification() {
        Map<String, Object> params = new HashMap<>();
        params.put("action", "request");
        params.put("alumniId", null);

        ToolResult result = tool.execute(params, 1L);

        assertTrue(result.isClarification());
        assertTrue(result.text().contains("Which alumni would you like to request mentorship from"));
        verifyNoInteractions(mentorshipService);
    }

    @Test
    void execute_respond_withoutRequestId_returnsClarification() {
        Map<String, Object> params = new HashMap<>();
        params.put("action", "respond");
        params.put("requestId", null);
        params.put("accept", true);

        ToolResult result = tool.execute(params, 1L);

        assertTrue(result.isClarification());
        assertTrue(result.text().contains("Specify request ID and action"));
        verifyNoInteractions(mentorshipService);
    }
}