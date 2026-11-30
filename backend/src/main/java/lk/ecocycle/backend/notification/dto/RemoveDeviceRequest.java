package lk.ecocycle.backend.notification.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

// The mobile app sends this on logout, so the phone stops getting the user's notifications
public record RemoveDeviceRequest(@NotBlank @Size(max = 200) String token) {
}