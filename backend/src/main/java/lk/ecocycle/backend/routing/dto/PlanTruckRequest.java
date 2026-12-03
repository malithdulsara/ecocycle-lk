package lk.ecocycle.backend.routing.dto;

import jakarta.validation.constraints.NotNull;

public record PlanTruckRequest(
        @NotNull(message = "Truck is required")
        Long truckId,

        @NotNull(message = "Driver is required")
        Long driverId
) {
}