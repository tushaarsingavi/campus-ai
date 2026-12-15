package com.campusconnect.campus_ai.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "user_preferences")
public class UserPreferences {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", unique = true, nullable = false)
    private Long userId;

    // Appearance & Personalization
    @Enumerated(EnumType.STRING)
    @Column(name = "theme")
    private Theme theme = Theme.SYSTEM;

    @Enumerated(EnumType.STRING)
    @Column(name = "accent_color")
    private AccentColor accentColor = AccentColor.BLUE;

    @Enumerated(EnumType.STRING)
    @Column(name = "font_size")
    private FontSize fontSize = FontSize.MEDIUM;

    @Column(name = "compact_mode")
    private boolean compactMode = false;

    @Column(name = "reduce_animations")
    private boolean reduceAnimations = false;

    @Enumerated(EnumType.STRING)
    @Column(name = "sidebar_preference")
    private SidebarPreference sidebarPreference = SidebarPreference.EXPANDED;

    // Account Settings (handled by User entity mostly, but we can store preferences here)

    // Privacy & Security
    @Enumerated(EnumType.STRING)
    @Column(name = "profile_visibility")
    private ProfileVisibility profileVisibility = ProfileVisibility.CONNECTIONS;

    @Column(name = "show_email")
    private boolean showEmail = false;

    @Column(name = "show_contact_info")
    private boolean showContactInfo = false;

    @Enumerated(EnumType.STRING)
    @Column(name = "connection_requests_from")
    private ConnectionRequestsFrom connectionRequestsFrom = ConnectionRequestsFrom.EVERYONE;

    @Enumerated(EnumType.STRING)
    @Column(name = "team_invites_from")
    private TeamInvitesFrom teamInvitesFrom = TeamInvitesFrom.EVERYONE;

    // Notification Preferences
    @Column(name = "notify_connection_requests")
    private boolean notifyConnectionRequests = true;

    @Column(name = "notify_accepted_connections")
    private boolean notifyAcceptedConnections = true;

    @Column(name = "notify_team_invitations")
    private boolean notifyTeamInvitations = true;

    @Column(name = "notify_team_application_updates")
    private boolean notifyTeamApplicationUpdates = true;

    @Column(name = "notify_hackathon_announcements")
    private boolean notifyHackathonAnnouncements = true;

    @Column(name = "notify_event_reminders")
    private boolean notifyEventReminders = true;

    @Column(name = "notify_platform_announcements")
    private boolean notifyPlatformAnnouncements = true;

    @Column(name = "notify_email")
    private boolean notifyEmail = true;

    @Column(name = "notify_in_app")
    private boolean notifyInApp = true;

    // Accessibility
    @Column(name = "larger_text")
    private boolean largerText = false;

    @Column(name = "high_contrast")
    private boolean highContrast = false;

    @Column(name = "reduce_motion")
    private boolean reduceMotion = false;

    @Column(name = "keyboard_navigation")
    private boolean keyboardNavigation = false;

    @Column(name = "screen_reader_optimized")
    private boolean screenReaderOptimized = false;

    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at")
    private LocalDateTime updatedAt = LocalDateTime.now();

    public UserPreferences() {}

    public UserPreferences(Long userId) {
        this.userId = userId;
    }

    // Getters and Setters
    public Long getId() { return id; }
    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }

    public Theme getTheme() { return theme; }
    public void setTheme(Theme theme) { this.theme = theme; }

    public AccentColor getAccentColor() { return accentColor; }
    public void setAccentColor(AccentColor accentColor) { this.accentColor = accentColor; }

    public FontSize getFontSize() { return fontSize; }
    public void setFontSize(FontSize fontSize) { this.fontSize = fontSize; }

    public boolean isCompactMode() { return compactMode; }
    public void setCompactMode(boolean compactMode) { this.compactMode = compactMode; }

    public boolean isReduceAnimations() { return reduceAnimations; }
    public void setReduceAnimations(boolean reduceAnimations) { this.reduceAnimations = reduceAnimations; }

    public SidebarPreference getSidebarPreference() { return sidebarPreference; }
    public void setSidebarPreference(SidebarPreference sidebarPreference) { this.sidebarPreference = sidebarPreference; }

    public ProfileVisibility getProfileVisibility() { return profileVisibility; }
    public void setProfileVisibility(ProfileVisibility profileVisibility) { this.profileVisibility = profileVisibility; }

    public boolean isShowEmail() { return showEmail; }
    public void setShowEmail(boolean showEmail) { this.showEmail = showEmail; }

    public boolean isShowContactInfo() { return showContactInfo; }
    public void setShowContactInfo(boolean showContactInfo) { this.showContactInfo = showContactInfo; }

    public ConnectionRequestsFrom getConnectionRequestsFrom() { return connectionRequestsFrom; }
    public void setConnectionRequestsFrom(ConnectionRequestsFrom connectionRequestsFrom) { this.connectionRequestsFrom = connectionRequestsFrom; }

    public TeamInvitesFrom getTeamInvitesFrom() { return teamInvitesFrom; }
    public void setTeamInvitesFrom(TeamInvitesFrom teamInvitesFrom) { this.teamInvitesFrom = teamInvitesFrom; }

    public boolean isNotifyConnectionRequests() { return notifyConnectionRequests; }
    public void setNotifyConnectionRequests(boolean notifyConnectionRequests) { this.notifyConnectionRequests = notifyConnectionRequests; }

    public boolean isNotifyAcceptedConnections() { return notifyAcceptedConnections; }
    public void setNotifyAcceptedConnections(boolean notifyAcceptedConnections) { this.notifyAcceptedConnections = notifyAcceptedConnections; }

    public boolean isNotifyTeamInvitations() { return notifyTeamInvitations; }
    public void setNotifyTeamInvitations(boolean notifyTeamInvitations) { this.notifyTeamInvitations = notifyTeamInvitations; }

    public boolean isNotifyTeamApplicationUpdates() { return notifyTeamApplicationUpdates; }
    public void setNotifyTeamApplicationUpdates(boolean notifyTeamApplicationUpdates) { this.notifyTeamApplicationUpdates = notifyTeamApplicationUpdates; }

    public boolean isNotifyHackathonAnnouncements() { return notifyHackathonAnnouncements; }
    public void setNotifyHackathonAnnouncements(boolean notifyHackathonAnnouncements) { this.notifyHackathonAnnouncements = notifyHackathonAnnouncements; }

    public boolean isNotifyEventReminders() { return notifyEventReminders; }
    public void setNotifyEventReminders(boolean notifyEventReminders) { this.notifyEventReminders = notifyEventReminders; }

    public boolean isNotifyPlatformAnnouncements() { return notifyPlatformAnnouncements; }
    public void setNotifyPlatformAnnouncements(boolean notifyPlatformAnnouncements) { this.notifyPlatformAnnouncements = notifyPlatformAnnouncements; }

    public boolean isNotifyEmail() { return notifyEmail; }
    public void setNotifyEmail(boolean notifyEmail) { this.notifyEmail = notifyEmail; }

    public boolean isNotifyInApp() { return notifyInApp; }
    public void setNotifyInApp(boolean notifyInApp) { this.notifyInApp = notifyInApp; }

    public boolean isLargerText() { return largerText; }
    public void setLargerText(boolean largerText) { this.largerText = largerText; }

    public boolean isHighContrast() { return highContrast; }
    public void setHighContrast(boolean highContrast) { this.highContrast = highContrast; }

    public boolean isReduceMotion() { return reduceMotion; }
    public void setReduceMotion(boolean reduceMotion) { this.reduceMotion = reduceMotion; }

    public boolean isKeyboardNavigation() { return keyboardNavigation; }
    public void setKeyboardNavigation(boolean keyboardNavigation) { this.keyboardNavigation = keyboardNavigation; }

    public boolean isScreenReaderOptimized() { return screenReaderOptimized; }
    public void setScreenReaderOptimized(boolean screenReaderOptimized) { this.screenReaderOptimized = screenReaderOptimized; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }

    // Enums
    public enum Theme {
        LIGHT, DARK, SYSTEM
    }

    public enum AccentColor {
        BLUE, PURPLE, GREEN, CYAN
    }

    public enum FontSize {
        SMALL, MEDIUM, LARGE
    }

    public enum SidebarPreference {
        EXPANDED, COLLAPSED
    }

    public enum ProfileVisibility {
        PUBLIC, CONNECTIONS, PRIVATE
    }

    public enum ConnectionRequestsFrom {
        EVERYONE, CONNECTIONS_ONLY, NO_ONE
    }

    public enum TeamInvitesFrom {
        EVERYONE, CONNECTIONS_ONLY, NO_ONE
    }
}