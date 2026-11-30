package lk.ecocycle.backend.notification;

// What a notification is about. "sms" = important enough to also send as an SMS.
public enum NotificationType {
    COLLECTION_REMINDER(true), // "Plastic collection tomorrow"
    SCHEDULE_CHANGE(true),     // holiday: collection cancelled or moved
    PICKUP_UPDATE(true),       // special pickup approved, driver assigned, ...
    COMPLAINT_UPDATE(true),    // complaint being handled, resolved, ...
    POINTS(false),             // recycling points added
    NEW_TASK(false);           // staff: a pickup, complaint or drop-off waiting for you

    private final boolean sms;

    NotificationType(boolean sms) {
        this.sms = sms;
    }

    public boolean isSms() {
        return sms;
    }
}