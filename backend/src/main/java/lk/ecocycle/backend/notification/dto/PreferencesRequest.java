package lk.ecocycle.backend.notification.dto;

import jakarta.validation.constraints.NotNull;

public record PreferencesRequest(
        @NotNull Boolean emailEnabled,
        @NotNull Boolean smsEnabled,
        @NotNull Boolean collectionReminders
) {
}