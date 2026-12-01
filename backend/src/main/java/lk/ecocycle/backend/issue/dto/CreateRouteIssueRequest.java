package lk.ecocycle.backend.issue.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lk.ecocycle.backend.issue.RouteIssueType;

// Sent from the driver app
public record CreateRouteIssueRequest(
        @NotNull(message = "Choose what the problem is")
        RouteIssueType type,

        @NotBlank(message = "Describe the problem")
        @Size(max = 1000)
        String description,

        // Optional: the route the driver is on. Left out = the route in progress (if any).
        Long routeId,

        // Optional: the special pickup the problem is about
        Long pickupId,

        // Optional: where the driver is now
        Double latitude,
        Double longitude,

        // Optional: fileName returned by the photo upload
        @Size(max = 100)
        String photoFileName
) {
}