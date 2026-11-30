package lk.ecocycle.backend.notification.dto;

public record PreferencesResponse(
        boolean emailEnabled,
        boolean smsEnabled,
        boolean collectionReminders,
        String email, // where emails go
        String phone  // where SMS go (null = no phone number on the account)
) {
}