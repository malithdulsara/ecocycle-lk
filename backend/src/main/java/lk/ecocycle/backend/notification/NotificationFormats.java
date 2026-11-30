package lk.ecocycle.backend.notification;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

// Dates and times the way people read them in a message
public final class NotificationFormats {

    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("EEE d MMM", Locale.ENGLISH);
    private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("h:mm a", Locale.ENGLISH);

    private NotificationFormats() {
    }

    // 2026-12-02 -> "Wed 2 Dec"
    public static String date(LocalDate date) {
        return date.format(DATE);
    }

    // 07:00 -> "7:00 AM"
    public static String time(LocalTime time) {
        return time.format(TIME);
    }
}