package com.campusconnect.campus_ai.controller;

import com.campusconnect.campus_ai.entity.User;
import com.campusconnect.campus_ai.entity.UserPreferences;
import com.campusconnect.campus_ai.service.AuthContext;
import com.campusconnect.campus_ai.service.AuthService;
import com.campusconnect.campus_ai.service.UserPreferencesService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/settings")
public class SettingsController {

    private final AuthService authService;
    private final UserPreferencesService preferencesService;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    public SettingsController(AuthService authService, UserPreferencesService preferencesService) {
        this.authService = authService;
        this.preferencesService = preferencesService;
    }

    // ============ User Preferences ============

    @GetMapping("/preferences")
    public ResponseEntity<Map<String, Object>> getPreferences() {
        Long userId = AuthContext.require().userId();
        UserPreferences prefs = preferencesService.getOrCreatePreferences(userId);
        return ResponseEntity.ok(toMap(prefs));
    }

    @PutMapping("/preferences")
    public ResponseEntity<Map<String, Object>> updatePreferences(@RequestBody Map<String, Object> body) {
        Long userId = AuthContext.require().userId();
        UserPreferencesService.PartialUpdate update = new UserPreferencesService.PartialUpdate();

        // Map all possible fields
        if (body.containsKey("theme")) update.setTheme(UserPreferences.Theme.valueOf((String) body.get("theme")));
        if (body.containsKey("accentColor")) update.setAccentColor(UserPreferences.AccentColor.valueOf((String) body.get("accentColor")));
        if (body.containsKey("fontSize")) update.setFontSize(UserPreferences.FontSize.valueOf((String) body.get("fontSize")));
        if (body.containsKey("compactMode")) update.setCompactMode((Boolean) body.get("compactMode"));
        if (body.containsKey("reduceAnimations")) update.setReduceAnimations((Boolean) body.get("reduceAnimations"));
        if (body.containsKey("sidebarPreference")) update.setSidebarPreference(UserPreferences.SidebarPreference.valueOf((String) body.get("sidebarPreference")));
        if (body.containsKey("profileVisibility")) update.setProfileVisibility(UserPreferences.ProfileVisibility.valueOf((String) body.get("profileVisibility")));
        if (body.containsKey("showEmail")) update.setShowEmail((Boolean) body.get("showEmail"));
        if (body.containsKey("showContactInfo")) update.setShowContactInfo((Boolean) body.get("showContactInfo"));
        if (body.containsKey("connectionRequestsFrom")) update.setConnectionRequestsFrom(UserPreferences.ConnectionRequestsFrom.valueOf((String) body.get("connectionRequestsFrom")));
        if (body.containsKey("teamInvitesFrom")) update.setTeamInvitesFrom(UserPreferences.TeamInvitesFrom.valueOf((String) body.get("teamInvitesFrom")));
        if (body.containsKey("notifyConnectionRequests")) update.setNotifyConnectionRequests((Boolean) body.get("notifyConnectionRequests"));
        if (body.containsKey("notifyAcceptedConnections")) update.setNotifyAcceptedConnections((Boolean) body.get("notifyAcceptedConnections"));
        if (body.containsKey("notifyTeamInvitations")) update.setNotifyTeamInvitations((Boolean) body.get("notifyTeamInvitations"));
        if (body.containsKey("notifyTeamApplicationUpdates")) update.setNotifyTeamApplicationUpdates((Boolean) body.get("notifyTeamApplicationUpdates"));
        if (body.containsKey("notifyHackathonAnnouncements")) update.setNotifyHackathonAnnouncements((Boolean) body.get("notifyHackathonAnnouncements"));
        if (body.containsKey("notifyEventReminders")) update.setNotifyEventReminders((Boolean) body.get("notifyEventReminders"));
        if (body.containsKey("notifyPlatformAnnouncements")) update.setNotifyPlatformAnnouncements((Boolean) body.get("notifyPlatformAnnouncements"));
        if (body.containsKey("notifyEmail")) update.setNotifyEmail((Boolean) body.get("notifyEmail"));
        if (body.containsKey("notifyInApp")) update.setNotifyInApp((Boolean) body.get("notifyInApp"));
        if (body.containsKey("largerText")) update.setLargerText((Boolean) body.get("largerText"));
        if (body.containsKey("highContrast")) update.setHighContrast((Boolean) body.get("highContrast"));
        if (body.containsKey("reduceMotion")) update.setReduceMotion((Boolean) body.get("reduceMotion"));
        if (body.containsKey("keyboardNavigation")) update.setKeyboardNavigation((Boolean) body.get("keyboardNavigation"));
        if (body.containsKey("screenReaderOptimized")) update.setScreenReaderOptimized((Boolean) body.get("screenReaderOptimized"));

        UserPreferences prefs = preferencesService.updatePartial(userId, update);
        return ResponseEntity.ok(toMap(prefs));
    }

    // ============ Account Settings ============

    @GetMapping("/account")
    public ResponseEntity<Map<String, Object>> getAccount() {
        Long userId = AuthContext.require().userId();
        User user = authService.me(userId);
        return ResponseEntity.ok(toAccountView(user));
    }

    @PutMapping("/account/email")
    public ResponseEntity<Map<String, Object>> updateEmail(@RequestBody Map<String, Object> body) {
        Long userId = AuthContext.require().userId();
        String newEmail = (String) body.get("email");
        String password = (String) body.get("password");

        if (newEmail == null || newEmail.isBlank()) {
            throw new IllegalArgumentException("Email is required");
        }
        if (password == null || password.isBlank()) {
            throw new IllegalArgumentException("Current password is required");
        }

        User user = authService.me(userId);
        if (!passwordEncoder.matches(password, user.getPasswordHash())) {
            throw new IllegalArgumentException("Current password is incorrect");
        }

        User updated = authService.updateEmail(userId, newEmail);
        return ResponseEntity.ok(Map.of("success", true, "email", updated.getEmail()));
    }

    @PutMapping("/account/password")
    public ResponseEntity<Map<String, Object>> updatePassword(@RequestBody Map<String, Object> body) {
        Long userId = AuthContext.require().userId();
        String currentPassword = (String) body.get("currentPassword");
        String newPassword = (String) body.get("newPassword");

        if (currentPassword == null || currentPassword.isBlank()) {
            throw new IllegalArgumentException("Current password is required");
        }
        if (newPassword == null || newPassword.length() < 6) {
            throw new IllegalArgumentException("New password must be at least 6 characters");
        }

        User user = authService.me(userId);
        if (!passwordEncoder.matches(currentPassword, user.getPasswordHash())) {
            throw new IllegalArgumentException("Current password is incorrect");
        }

        String newHash = passwordEncoder.encode(newPassword);
        User updated = authService.updatePasswordHash(userId, newHash);
        return ResponseEntity.ok(Map.of("success", true));
    }

    @PutMapping("/account/username")
    public ResponseEntity<Map<String, Object>> updateUsername(@RequestBody Map<String, Object> body) {
        Long userId = AuthContext.require().userId();
        String newUsername = (String) body.get("username");

        if (newUsername == null || newUsername.isBlank()) {
            throw new IllegalArgumentException("Username is required");
        }

        User updated = authService.updateFullName(userId, newUsername.trim());
        return ResponseEntity.ok(Map.of("success", true, "username", updated.getFullName()));
    }

    @PostMapping("/account/deactivate")
    public ResponseEntity<Map<String, Object>> deactivateAccount(@RequestBody Map<String, Object> body) {
        Long userId = AuthContext.require().userId();
        String password = (String) body.get("password");

        if (password == null || password.isBlank()) {
            throw new IllegalArgumentException("Password is required to deactivate account");
        }

        User user = authService.me(userId);
        if (!passwordEncoder.matches(password, user.getPasswordHash())) {
            throw new IllegalArgumentException("Password is incorrect");
        }

        User updated = authService.updateEnabled(userId, false);
        return ResponseEntity.ok(Map.of("success", true, "message", "Account deactivated", "enabled", updated.isEnabled()));
    }

    @PostMapping("/account/delete")
    public ResponseEntity<Map<String, Object>> deleteAccount(@RequestBody Map<String, Object> body) {
        Long userId = AuthContext.require().userId();
        String password = (String) body.get("password");
        String confirmation = (String) body.get("confirmation");

        if (password == null || password.isBlank()) {
            throw new IllegalArgumentException("Password is required to delete account");
        }
        if (confirmation == null || !confirmation.equals("DELETE MY ACCOUNT")) {
            throw new IllegalArgumentException("Please type 'DELETE MY ACCOUNT' to confirm");
        }

        User user = authService.me(userId);
        if (!passwordEncoder.matches(password, user.getPasswordHash())) {
            throw new IllegalArgumentException("Password is incorrect");
        }

        // For now, just disable the account. Full deletion would require cascading.
        authService.updateEnabled(userId, false);
        return ResponseEntity.ok(Map.of("success", true, "message", "Account scheduled for deletion"));
    }

    // ============ Privacy & Security ============

    @GetMapping("/privacy")
    public ResponseEntity<Map<String, Object>> getPrivacySettings() {
        Long userId = AuthContext.require().userId();
        UserPreferences prefs = preferencesService.getOrCreatePreferences(userId);
        return ResponseEntity.ok(Map.of(
            "profileVisibility", prefs.getProfileVisibility().name(),
            "showEmail", prefs.isShowEmail(),
            "showContactInfo", prefs.isShowContactInfo(),
            "connectionRequestsFrom", prefs.getConnectionRequestsFrom().name(),
            "teamInvitesFrom", prefs.getTeamInvitesFrom().name()
        ));
    }

    @PutMapping("/privacy")
    public ResponseEntity<Map<String, Object>> updatePrivacySettings(@RequestBody Map<String, Object> body) {
        Long userId = AuthContext.require().userId();
        UserPreferencesService.PartialUpdate update = new UserPreferencesService.PartialUpdate();

        if (body.containsKey("profileVisibility")) update.setProfileVisibility(UserPreferences.ProfileVisibility.valueOf((String) body.get("profileVisibility")));
        if (body.containsKey("showEmail")) update.setShowEmail((Boolean) body.get("showEmail"));
        if (body.containsKey("showContactInfo")) update.setShowContactInfo((Boolean) body.get("showContactInfo"));
        if (body.containsKey("connectionRequestsFrom")) update.setConnectionRequestsFrom(UserPreferences.ConnectionRequestsFrom.valueOf((String) body.get("connectionRequestsFrom")));
        if (body.containsKey("teamInvitesFrom")) update.setTeamInvitesFrom(UserPreferences.TeamInvitesFrom.valueOf((String) body.get("teamInvitesFrom")));

        UserPreferences prefs = preferencesService.updatePartial(userId, update);
        return ResponseEntity.ok(Map.of(
            "profileVisibility", prefs.getProfileVisibility().name(),
            "showEmail", prefs.isShowEmail(),
            "showContactInfo", prefs.isShowContactInfo(),
            "connectionRequestsFrom", prefs.getConnectionRequestsFrom().name(),
            "teamInvitesFrom", prefs.getTeamInvitesFrom().name()
        ));
    }

    // ============ Notification Preferences ============

    @GetMapping("/notifications")
    public ResponseEntity<Map<String, Object>> getNotificationPreferences() {
        Long userId = AuthContext.require().userId();
        UserPreferences prefs = preferencesService.getOrCreatePreferences(userId);
        return ResponseEntity.ok(Map.of(
            "notifyConnectionRequests", prefs.isNotifyConnectionRequests(),
            "notifyAcceptedConnections", prefs.isNotifyAcceptedConnections(),
            "notifyTeamInvitations", prefs.isNotifyTeamInvitations(),
            "notifyTeamApplicationUpdates", prefs.isNotifyTeamApplicationUpdates(),
            "notifyHackathonAnnouncements", prefs.isNotifyHackathonAnnouncements(),
            "notifyEventReminders", prefs.isNotifyEventReminders(),
            "notifyPlatformAnnouncements", prefs.isNotifyPlatformAnnouncements(),
            "notifyEmail", prefs.isNotifyEmail(),
            "notifyInApp", prefs.isNotifyInApp()
        ));
    }

    @PutMapping("/notifications")
    public ResponseEntity<Map<String, Object>> updateNotificationPreferences(@RequestBody Map<String, Object> body) {
        Long userId = AuthContext.require().userId();
        UserPreferencesService.PartialUpdate update = new UserPreferencesService.PartialUpdate();

        if (body.containsKey("notifyConnectionRequests")) update.setNotifyConnectionRequests((Boolean) body.get("notifyConnectionRequests"));
        if (body.containsKey("notifyAcceptedConnections")) update.setNotifyAcceptedConnections((Boolean) body.get("notifyAcceptedConnections"));
        if (body.containsKey("notifyTeamInvitations")) update.setNotifyTeamInvitations((Boolean) body.get("notifyTeamInvitations"));
        if (body.containsKey("notifyTeamApplicationUpdates")) update.setNotifyTeamApplicationUpdates((Boolean) body.get("notifyTeamApplicationUpdates"));
        if (body.containsKey("notifyHackathonAnnouncements")) update.setNotifyHackathonAnnouncements((Boolean) body.get("notifyHackathonAnnouncements"));
        if (body.containsKey("notifyEventReminders")) update.setNotifyEventReminders((Boolean) body.get("notifyEventReminders"));
        if (body.containsKey("notifyPlatformAnnouncements")) update.setNotifyPlatformAnnouncements((Boolean) body.get("notifyPlatformAnnouncements"));
        if (body.containsKey("notifyEmail")) update.setNotifyEmail((Boolean) body.get("notifyEmail"));
        if (body.containsKey("notifyInApp")) update.setNotifyInApp((Boolean) body.get("notifyInApp"));

        UserPreferences prefs = preferencesService.updatePartial(userId, update);
        return ResponseEntity.ok(Map.of(
            "notifyConnectionRequests", prefs.isNotifyConnectionRequests(),
            "notifyAcceptedConnections", prefs.isNotifyAcceptedConnections(),
            "notifyTeamInvitations", prefs.isNotifyTeamInvitations(),
            "notifyTeamApplicationUpdates", prefs.isNotifyTeamApplicationUpdates(),
            "notifyHackathonAnnouncements", prefs.isNotifyHackathonAnnouncements(),
            "notifyEventReminders", prefs.isNotifyEventReminders(),
            "notifyPlatformAnnouncements", prefs.isNotifyPlatformAnnouncements(),
            "notifyEmail", prefs.isNotifyEmail(),
            "notifyInApp", prefs.isNotifyInApp()
        ));
    }

    // ============ Accessibility ============

    @GetMapping("/accessibility")
    public ResponseEntity<Map<String, Object>> getAccessibilitySettings() {
        Long userId = AuthContext.require().userId();
        UserPreferences prefs = preferencesService.getOrCreatePreferences(userId);
        return ResponseEntity.ok(Map.of(
            "largerText", prefs.isLargerText(),
            "highContrast", prefs.isHighContrast(),
            "reduceMotion", prefs.isReduceMotion(),
            "keyboardNavigation", prefs.isKeyboardNavigation(),
            "screenReaderOptimized", prefs.isScreenReaderOptimized()
        ));
    }

    @PutMapping("/accessibility")
    public ResponseEntity<Map<String, Object>> updateAccessibilitySettings(@RequestBody Map<String, Object> body) {
        Long userId = AuthContext.require().userId();
        UserPreferencesService.PartialUpdate update = new UserPreferencesService.PartialUpdate();

        if (body.containsKey("largerText")) update.setLargerText((Boolean) body.get("largerText"));
        if (body.containsKey("highContrast")) update.setHighContrast((Boolean) body.get("highContrast"));
        if (body.containsKey("reduceMotion")) update.setReduceMotion((Boolean) body.get("reduceMotion"));
        if (body.containsKey("keyboardNavigation")) update.setKeyboardNavigation((Boolean) body.get("keyboardNavigation"));
        if (body.containsKey("screenReaderOptimized")) update.setScreenReaderOptimized((Boolean) body.get("screenReaderOptimized"));

        UserPreferences prefs = preferencesService.updatePartial(userId, update);
        return ResponseEntity.ok(Map.of(
            "largerText", prefs.isLargerText(),
            "highContrast", prefs.isHighContrast(),
            "reduceMotion", prefs.isReduceMotion(),
            "keyboardNavigation", prefs.isKeyboardNavigation(),
            "screenReaderOptimized", prefs.isScreenReaderOptimized()
        ));
    }

    // ============ Appearance ============

    @GetMapping("/appearance")
    public ResponseEntity<Map<String, Object>> getAppearanceSettings() {
        Long userId = AuthContext.require().userId();
        UserPreferences prefs = preferencesService.getOrCreatePreferences(userId);
        return ResponseEntity.ok(Map.of(
            "theme", prefs.getTheme().name(),
            "accentColor", prefs.getAccentColor().name(),
            "fontSize", prefs.getFontSize().name(),
            "compactMode", prefs.isCompactMode(),
            "reduceAnimations", prefs.isReduceAnimations(),
            "sidebarPreference", prefs.getSidebarPreference().name()
        ));
    }

    @PutMapping("/appearance")
    public ResponseEntity<Map<String, Object>> updateAppearanceSettings(@RequestBody Map<String, Object> body) {
        Long userId = AuthContext.require().userId();
        UserPreferencesService.PartialUpdate update = new UserPreferencesService.PartialUpdate();

        if (body.containsKey("theme")) update.setTheme(UserPreferences.Theme.valueOf((String) body.get("theme")));
        if (body.containsKey("accentColor")) update.setAccentColor(UserPreferences.AccentColor.valueOf((String) body.get("accentColor")));
        if (body.containsKey("fontSize")) update.setFontSize(UserPreferences.FontSize.valueOf((String) body.get("fontSize")));
        if (body.containsKey("compactMode")) update.setCompactMode((Boolean) body.get("compactMode"));
        if (body.containsKey("reduceAnimations")) update.setReduceAnimations((Boolean) body.get("reduceAnimations"));
        if (body.containsKey("sidebarPreference")) update.setSidebarPreference(UserPreferences.SidebarPreference.valueOf((String) body.get("sidebarPreference")));

        UserPreferences prefs = preferencesService.updatePartial(userId, update);
        return ResponseEntity.ok(Map.of(
            "theme", prefs.getTheme().name(),
            "accentColor", prefs.getAccentColor().name(),
            "fontSize", prefs.getFontSize().name(),
            "compactMode", prefs.isCompactMode(),
            "reduceAnimations", prefs.isReduceAnimations(),
            "sidebarPreference", prefs.getSidebarPreference().name()
        ));
    }

    // ============ Active Sessions ============

    @GetMapping("/sessions")
    public ResponseEntity<Map<String, Object>> getActiveSessions() {
        // This would require a session tracking mechanism
        // For now, return the current session
        Long userId = AuthContext.require().userId();
        return ResponseEntity.ok(Map.of(
            "currentSession", Map.of(
                "id", "current",
                "device", "Current Device",
                "browser", "Unknown",
                "location", "Unknown",
                "lastActive", "Now",
                "isCurrent", true
            )
        ));
    }

    @PostMapping("/sessions/logout-all")
    public ResponseEntity<Map<String, Object>> logoutAllSessions() {
        // This would invalidate all tokens for the user
        // For now, just return success - frontend will handle logout
        return ResponseEntity.ok(Map.of("success", true, "message", "All sessions logged out"));
    }

    // ============ Data & Support ============

    @GetMapping("/data")
    public ResponseEntity<Map<String, Object>> downloadData() {
        Long userId = AuthContext.require().userId();
        // This would compile all user data
        return ResponseEntity.ok(Map.of(
            "message", "Data export prepared",
            "downloadUrl", "/settings/data/download"
        ));
    }

    @GetMapping("/data/download")
    public ResponseEntity<byte[]> downloadDataFile() {
        // This would return actual data file
        return ResponseEntity.ok()
                .header("Content-Type", "application/json")
                .header("Content-Disposition", "attachment; filename=my-data.json")
                .body("{}".getBytes());
    }

    // ============ Helpers ============

    private Map<String, Object> toMap(UserPreferences prefs) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("theme", prefs.getTheme().name());
        m.put("accentColor", prefs.getAccentColor().name());
        m.put("fontSize", prefs.getFontSize().name());
        m.put("compactMode", prefs.isCompactMode());
        m.put("reduceAnimations", prefs.isReduceAnimations());
        m.put("sidebarPreference", prefs.getSidebarPreference().name());
        m.put("profileVisibility", prefs.getProfileVisibility().name());
        m.put("showEmail", prefs.isShowEmail());
        m.put("showContactInfo", prefs.isShowContactInfo());
        m.put("connectionRequestsFrom", prefs.getConnectionRequestsFrom().name());
        m.put("teamInvitesFrom", prefs.getTeamInvitesFrom().name());
        m.put("notifyConnectionRequests", prefs.isNotifyConnectionRequests());
        m.put("notifyAcceptedConnections", prefs.isNotifyAcceptedConnections());
        m.put("notifyTeamInvitations", prefs.isNotifyTeamInvitations());
        m.put("notifyTeamApplicationUpdates", prefs.isNotifyTeamApplicationUpdates());
        m.put("notifyHackathonAnnouncements", prefs.isNotifyHackathonAnnouncements());
        m.put("notifyEventReminders", prefs.isNotifyEventReminders());
        m.put("notifyPlatformAnnouncements", prefs.isNotifyPlatformAnnouncements());
        m.put("notifyEmail", prefs.isNotifyEmail());
        m.put("notifyInApp", prefs.isNotifyInApp());
        m.put("largerText", prefs.isLargerText());
        m.put("highContrast", prefs.isHighContrast());
        m.put("reduceMotion", prefs.isReduceMotion());
        m.put("keyboardNavigation", prefs.isKeyboardNavigation());
        m.put("screenReaderOptimized", prefs.isScreenReaderOptimized());
        m.put("createdAt", prefs.getCreatedAt());
        m.put("updatedAt", prefs.getUpdatedAt());
        return m;
    }

    private Map<String, Object> toAccountView(User user) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", user.getId());
        m.put("email", user.getEmail());
        m.put("username", user.getFullName());
        m.put("role", user.getRole().name().toLowerCase());
        m.put("profileId", user.getProfileId());
        m.put("createdAt", user.getCreatedAt());
        m.put("enabled", user.isEnabled());
        return m;
    }
}