package lk.ecocycle.backend.routing.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lk.ecocycle.backend.routing.SiteType;

public record SiteRequest(
        @NotNull(message = "Council is required")
        Long councilId,

        @NotBlank(message = "Name is required")
        @Size(max = 150, message = "Name is too long")
        String name,

        @NotNull(message = "Choose depot or disposal site")
        SiteType siteType,

        @NotNull(message = "Choose the place on the map")
        Double latitude,

        @NotNull(message = "Choose the place on the map")
        Double longitude
) {
}