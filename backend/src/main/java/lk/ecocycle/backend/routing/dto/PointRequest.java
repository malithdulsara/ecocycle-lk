package lk.ecocycle.backend.routing.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record PointRequest(
        // e.g. "Galle Road - Wellawatte junction"
        @NotBlank(message = "Name is required")
        @Size(max = 150, message = "Name is too long")
        String name,

        @NotNull(message = "Choose the place on the map")
        Double latitude,

        @NotNull(message = "Choose the place on the map")
        Double longitude,

        @NotNull(message = "Estimated waste is required")
        @Min(value = 1, message = "Estimated waste must be at least 1 kg")
        @Max(value = 20000, message = "Estimated waste is too big")
        Integer estimatedKg,

        // null = active
        Boolean active
) {
}