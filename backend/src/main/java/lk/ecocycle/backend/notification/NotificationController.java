package lk.ecocycle.backend.notification;

import jakarta.validation.Valid;
import lk.ecocycle.backend.common.ApiResponse;
import lk.ecocycle.backend.notification.dto.NotificationResponse;
import lk.ecocycle.backend.notification.dto.PreferencesRequest;
import lk.ecocycle.backend.notification.dto.PreferencesResponse;
import lk.ecocycle.backend.notification.dto.RegisterDeviceRequest;
import lk.ecocycle.backend.notification.dto.ReminderRunResponse;
import lk.ecocycle.backend.notification.dto.RemoveDeviceRequest;
import lk.ecocycle.backend.notification.dto.UnreadCountResponse;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

// Every logged-in user: their own notifications and settings
@RestController
@RequestMapping("/api/v1/notifications")
public class NotificationController {

    private final NotificationService notificationService;
    private final CollectionReminderService reminderService;

    public NotificationController(NotificationService notificationService,
                                  CollectionReminderService reminderService) {
        this.notificationService = notificationService;
        this.reminderService = reminderService;
    }

    @GetMapping
    public ApiResponse<List<NotificationResponse>> getMine(Authentication auth) {
        return ApiResponse.ok(notificationService.getMine(userId(auth)));
    }

    @GetMapping("/unread-count")
    public ApiResponse<UnreadCountResponse> countUnread(Authentication auth) {
        return ApiResponse.ok(new UnreadCountResponse(notificationService.countUnread(userId(auth))));
    }

    @PostMapping("/{id}/read")
    public ApiResponse<NotificationResponse> markRead(Authentication auth, @PathVariable Long id) {
        return ApiResponse.ok(notificationService.markRead(userId(auth), id));
    }

    @PostMapping("/read-all")
    public ApiResponse<UnreadCountResponse> markAllRead(Authentication auth) {
        notificationService.markAllRead(userId(auth));
        return ApiResponse.ok("All marked as read", new UnreadCountResponse(0));
    }

    @GetMapping("/preferences")
    public ApiResponse<PreferencesResponse> getPreferences(Authentication auth) {
        return ApiResponse.ok(notificationService.getPreferences(userId(auth)));
    }

    @PutMapping("/preferences")
    public ApiResponse<PreferencesResponse> updatePreferences(Authentication auth,
                                                              @Valid @RequestBody PreferencesRequest request) {
        return ApiResponse.ok("Settings saved", notificationService.updatePreferences(userId(auth), request));
    }

    // Mobile app: this phone wants push notifications
    @PostMapping("/devices")
    public ApiResponse<Void> registerDevice(Authentication auth, @Valid @RequestBody RegisterDeviceRequest request) {
        notificationService.registerDevice(userId(auth), request);
        return ApiResponse.ok("Phone registered", null);
    }

    // Mobile app, on logout: stop sending to this phone
    @PostMapping("/devices/remove")
    public ApiResponse<Void> removeDevice(Authentication auth, @Valid @RequestBody RemoveDeviceRequest request) {
        notificationService.removeDevice(userId(auth), request.token());
        return ApiResponse.ok("Phone removed", null);
    }

    // Admin: send tomorrow's collection reminders now instead of waiting for the evening
    @PostMapping("/reminders/run")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<ReminderRunResponse> runReminders() {
        ReminderRunResponse result = reminderService.sendTomorrowNow();
        return ApiResponse.ok("Reminders sent to " + result.households() + " households", result);
    }

    // The token's "sub" claim is the user id
    private Long userId(Authentication auth) {
        return Long.valueOf(auth.getName());
    }
}