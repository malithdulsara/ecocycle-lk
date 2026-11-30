package lk.ecocycle.backend.notification.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

// The mobile app sends its Expo push token after login
public record RegisterDeviceRequest(
        @NotBlank @Size(max = 200) String token,
        @NotBlank @Pattern(regexp = "android|ios", message = "must be android or ios") String platform
) {
}