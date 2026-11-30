package lk.ecocycle.backend.notification.dto;

import java.time.LocalDate;

// "Reminders for Wed 2 Dec sent to 12 households"
public record ReminderRunResponse(LocalDate collectionDate, int households) {
}