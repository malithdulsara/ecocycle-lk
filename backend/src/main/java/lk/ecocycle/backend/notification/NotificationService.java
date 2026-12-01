package lk.ecocycle.backend.notification;

import lk.ecocycle.backend.notification.dto.NotificationResponse;
import lk.ecocycle.backend.notification.dto.PreferencesRequest;
import lk.ecocycle.backend.notification.dto.PreferencesResponse;
import lk.ecocycle.backend.notification.dto.RegisterDeviceRequest;

import java.util.Collection;
import java.util.List;

public interface NotificationService {

    // ----- Used by other services -----

    // Saves the notification and, after the transaction commits, sends it live to the
    // browser and by email / SMS (if the user wants them)
    void notify(Long userId, NotificationType type, String title, String message, String link);

    // The same notification to many users, e.g. every household in a council
    void notifyAll(Collection<Long> userIds, NotificationType type, String title, String message, String link);

    // SMS to a phone number without an account (a guest who reported a complaint)
    void sendSms(String phone, String message);

    // ----- The logged-in user -----

    // Latest 50, newest first
    List<NotificationResponse> getMine(Long userId);

    long countUnread(Long userId);

    NotificationResponse markRead(Long userId, Long notificationId);

    int markAllRead(Long userId);

    PreferencesResponse getPreferences(Long userId);

    PreferencesResponse updatePreferences(Long userId, PreferencesRequest request);

    // ----- Mobile app push -----

    // Saves the phone's push token (or moves it to this user if someone else used the phone before)
    void registerDevice(Long userId, RegisterDeviceRequest request);

    // On logout: the phone stops getting this user's notifications
    void removeDevice(Long userId, String token);
}