package lk.ecocycle.backend.notification;

import java.util.List;

// Sent inside the transaction that saved the notifications.
// NotificationDispatcher picks them up after the transaction commits.
public final class NotificationEvents {

    private NotificationEvents() {
    }

    // New rows in the notifications table: send the live, email and SMS copies
    public record Created(List<Long> notificationIds) {
    }

    // An SMS to someone without an account (e.g. a guest who reported a complaint)
    public record SmsOnly(String phone, String message) {
    }
}