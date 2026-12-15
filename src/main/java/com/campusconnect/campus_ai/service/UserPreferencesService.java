package com.campusconnect.campus_ai.service;

import com.campusconnect.campus_ai.entity.UserPreferences;
import com.campusconnect.campus_ai.repository.UserPreferencesRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Optional;

@Service
public class UserPreferencesService {

    private final UserPreferencesRepository preferencesRepository;

    public UserPreferencesService(UserPreferencesRepository preferencesRepository) {
        this.preferencesRepository = preferencesRepository;
    }

    @Transactional
    public UserPreferences getOrCreatePreferences(Long userId) {
        return preferencesRepository.findByUserId(userId)
                .orElseGet(() -> {
                    UserPreferences prefs = new UserPreferences(userId);
                    return preferencesRepository.save(prefs);
                });
    }

    @Transactional
    public UserPreferences updatePreferences(Long userId, UserPreferences update) {
        UserPreferences existing = getOrCreatePreferences(userId);

        // Update all fields
        existing.setTheme(update.getTheme());
        existing.setAccentColor(update.getAccentColor());
        existing.setFontSize(update.getFontSize());
        existing.setCompactMode(update.isCompactMode());
        existing.setReduceAnimations(update.isReduceAnimations());
        existing.setSidebarPreference(update.getSidebarPreference());
        existing.setProfileVisibility(update.getProfileVisibility());
        existing.setShowEmail(update.isShowEmail());
        existing.setShowContactInfo(update.isShowContactInfo());
        existing.setConnectionRequestsFrom(update.getConnectionRequestsFrom());
        existing.setTeamInvitesFrom(update.getTeamInvitesFrom());
        existing.setNotifyConnectionRequests(update.isNotifyConnectionRequests());
        existing.setNotifyAcceptedConnections(update.isNotifyAcceptedConnections());
        existing.setNotifyTeamInvitations(update.isNotifyTeamInvitations());
        existing.setNotifyTeamApplicationUpdates(update.isNotifyTeamApplicationUpdates());
        existing.setNotifyHackathonAnnouncements(update.isNotifyHackathonAnnouncements());
        existing.setNotifyEventReminders(update.isNotifyEventReminders());
        existing.setNotifyPlatformAnnouncements(update.isNotifyPlatformAnnouncements());
        existing.setNotifyEmail(update.isNotifyEmail());
        existing.setNotifyInApp(update.isNotifyInApp());
        existing.setLargerText(update.isLargerText());
        existing.setHighContrast(update.isHighContrast());
        existing.setReduceMotion(update.isReduceMotion());
        existing.setKeyboardNavigation(update.isKeyboardNavigation());
        existing.setScreenReaderOptimized(update.isScreenReaderOptimized());
        existing.setUpdatedAt(LocalDateTime.now());

        return preferencesRepository.save(existing);
    }

    @Transactional
    public UserPreferences updatePartial(Long userId, PartialUpdate update) {
        UserPreferences existing = getOrCreatePreferences(userId);

        if (update.theme != null) existing.setTheme(update.theme);
        if (update.accentColor != null) existing.setAccentColor(update.accentColor);
        if (update.fontSize != null) existing.setFontSize(update.fontSize);
        if (update.compactMode != null) existing.setCompactMode(update.compactMode);
        if (update.reduceAnimations != null) existing.setReduceAnimations(update.reduceAnimations);
        if (update.sidebarPreference != null) existing.setSidebarPreference(update.sidebarPreference);
        if (update.profileVisibility != null) existing.setProfileVisibility(update.profileVisibility);
        if (update.showEmail != null) existing.setShowEmail(update.showEmail);
        if (update.showContactInfo != null) existing.setShowContactInfo(update.showContactInfo);
        if (update.connectionRequestsFrom != null) existing.setConnectionRequestsFrom(update.connectionRequestsFrom);
        if (update.teamInvitesFrom != null) existing.setTeamInvitesFrom(update.teamInvitesFrom);
        if (update.notifyConnectionRequests != null) existing.setNotifyConnectionRequests(update.notifyConnectionRequests);
        if (update.notifyAcceptedConnections != null) existing.setNotifyAcceptedConnections(update.notifyAcceptedConnections);
        if (update.notifyTeamInvitations != null) existing.setNotifyTeamInvitations(update.notifyTeamInvitations);
        if (update.notifyTeamApplicationUpdates != null) existing.setNotifyTeamApplicationUpdates(update.notifyTeamApplicationUpdates);
        if (update.notifyHackathonAnnouncements != null) existing.setNotifyHackathonAnnouncements(update.notifyHackathonAnnouncements);
        if (update.notifyEventReminders != null) existing.setNotifyEventReminders(update.notifyEventReminders);
        if (update.notifyPlatformAnnouncements != null) existing.setNotifyPlatformAnnouncements(update.notifyPlatformAnnouncements);
        if (update.notifyEmail != null) existing.setNotifyEmail(update.notifyEmail);
        if (update.notifyInApp != null) existing.setNotifyInApp(update.notifyInApp);
        if (update.largerText != null) existing.setLargerText(update.largerText);
        if (update.highContrast != null) existing.setHighContrast(update.highContrast);
        if (update.reduceMotion != null) existing.setReduceMotion(update.reduceMotion);
        if (update.keyboardNavigation != null) existing.setKeyboardNavigation(update.keyboardNavigation);
        if (update.screenReaderOptimized != null) existing.setScreenReaderOptimized(update.screenReaderOptimized);

        existing.setUpdatedAt(LocalDateTime.now());

        return preferencesRepository.save(existing);
    }

    public static class PartialUpdate {
        private UserPreferences.Theme theme;
        private UserPreferences.AccentColor accentColor;
        private UserPreferences.FontSize fontSize;
        private Boolean compactMode;
        private Boolean reduceAnimations;
        private UserPreferences.SidebarPreference sidebarPreference;
        private UserPreferences.ProfileVisibility profileVisibility;
        private Boolean showEmail;
        private Boolean showContactInfo;
        private UserPreferences.ConnectionRequestsFrom connectionRequestsFrom;
        private UserPreferences.TeamInvitesFrom teamInvitesFrom;
        private Boolean notifyConnectionRequests;
        private Boolean notifyAcceptedConnections;
        private Boolean notifyTeamInvitations;
        private Boolean notifyTeamApplicationUpdates;
        private Boolean notifyHackathonAnnouncements;
        private Boolean notifyEventReminders;
        private Boolean notifyPlatformAnnouncements;
        private Boolean notifyEmail;
        private Boolean notifyInApp;
        private Boolean largerText;
        private Boolean highContrast;
        private Boolean reduceMotion;
        private Boolean keyboardNavigation;
        private Boolean screenReaderOptimized;

        // Getters and setters
        public UserPreferences.Theme getTheme() { return theme; }
        public void setTheme(UserPreferences.Theme theme) { this.theme = theme; }
        public UserPreferences.AccentColor getAccentColor() { return accentColor; }
        public void setAccentColor(UserPreferences.AccentColor accentColor) { this.accentColor = accentColor; }
        public UserPreferences.FontSize getFontSize() { return fontSize; }
        public void setFontSize(UserPreferences.FontSize fontSize) { this.fontSize = fontSize; }
        public Boolean getCompactMode() { return compactMode; }
        public void setCompactMode(Boolean compactMode) { this.compactMode = compactMode; }
        public Boolean getReduceAnimations() { return reduceAnimations; }
        public void setReduceAnimations(Boolean reduceAnimations) { this.reduceAnimations = reduceAnimations; }
        public UserPreferences.SidebarPreference getSidebarPreference() { return sidebarPreference; }
        public void setSidebarPreference(UserPreferences.SidebarPreference sidebarPreference) { this.sidebarPreference = sidebarPreference; }
        public UserPreferences.ProfileVisibility getProfileVisibility() { return profileVisibility; }
        public void setProfileVisibility(UserPreferences.ProfileVisibility profileVisibility) { this.profileVisibility = profileVisibility; }
        public Boolean getShowEmail() { return showEmail; }
        public void setShowEmail(Boolean showEmail) { this.showEmail = showEmail; }
        public Boolean getShowContactInfo() { return showContactInfo; }
        public void setShowContactInfo(Boolean showContactInfo) { this.showContactInfo = showContactInfo; }
        public UserPreferences.ConnectionRequestsFrom getConnectionRequestsFrom() { return connectionRequestsFrom; }
        public void setConnectionRequestsFrom(UserPreferences.ConnectionRequestsFrom connectionRequestsFrom) { this.connectionRequestsFrom = connectionRequestsFrom; }
        public UserPreferences.TeamInvitesFrom getTeamInvitesFrom() { return teamInvitesFrom; }
        public void setTeamInvitesFrom(UserPreferences.TeamInvitesFrom teamInvitesFrom) { this.teamInvitesFrom = teamInvitesFrom; }
        public Boolean getNotifyConnectionRequests() { return notifyConnectionRequests; }
        public void setNotifyConnectionRequests(Boolean notifyConnectionRequests) { this.notifyConnectionRequests = notifyConnectionRequests; }
        public Boolean getNotifyAcceptedConnections() { return notifyAcceptedConnections; }
        public void setNotifyAcceptedConnections(Boolean notifyAcceptedConnections) { this.notifyAcceptedConnections = notifyAcceptedConnections; }
        public Boolean getNotifyTeamInvitations() { return notifyTeamInvitations; }
        public void setNotifyTeamInvitations(Boolean notifyTeamInvitations) { this.notifyTeamInvitations = notifyTeamInvitations; }
        public Boolean getNotifyTeamApplicationUpdates() { return notifyTeamApplicationUpdates; }
        public void setNotifyTeamApplicationUpdates(Boolean notifyTeamApplicationUpdates) { this.notifyTeamApplicationUpdates = notifyTeamApplicationUpdates; }
        public Boolean getNotifyHackathonAnnouncements() { return notifyHackathonAnnouncements; }
        public void setNotifyHackathonAnnouncements(Boolean notifyHackathonAnnouncements) { this.notifyHackathonAnnouncements = notifyHackathonAnnouncements; }
        public Boolean getNotifyEventReminders() { return notifyEventReminders; }
        public void setNotifyEventReminders(Boolean notifyEventReminders) { this.notifyEventReminders = notifyEventReminders; }
        public Boolean getNotifyPlatformAnnouncements() { return notifyPlatformAnnouncements; }
        public void setNotifyPlatformAnnouncements(Boolean notifyPlatformAnnouncements) { this.notifyPlatformAnnouncements = notifyPlatformAnnouncements; }
        public Boolean getNotifyEmail() { return notifyEmail; }
        public void setNotifyEmail(Boolean notifyEmail) { this.notifyEmail = notifyEmail; }
        public Boolean getNotifyInApp() { return notifyInApp; }
        public void setNotifyInApp(Boolean notifyInApp) { this.notifyInApp = notifyInApp; }
        public Boolean getLargerText() { return largerText; }
        public void setLargerText(Boolean largerText) { this.largerText = largerText; }
        public Boolean getHighContrast() { return highContrast; }
        public void setHighContrast(Boolean highContrast) { this.highContrast = highContrast; }
        public Boolean getReduceMotion() { return reduceMotion; }
        public void setReduceMotion(Boolean reduceMotion) { this.reduceMotion = reduceMotion; }
        public Boolean getKeyboardNavigation() { return keyboardNavigation; }
        public void setKeyboardNavigation(Boolean keyboardNavigation) { this.keyboardNavigation = keyboardNavigation; }
        public Boolean getScreenReaderOptimized() { return screenReaderOptimized; }
        public void setScreenReaderOptimized(Boolean screenReaderOptimized) { this.screenReaderOptimized = screenReaderOptimized; }
    }
}