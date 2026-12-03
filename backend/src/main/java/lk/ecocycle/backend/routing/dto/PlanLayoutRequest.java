package lk.ecocycle.backend.routing.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

import java.util.List;

// The officer's manual changes: the full list of stops of every truck, in driving order.
// A stop that is not in any list becomes unassigned.
public record PlanLayoutRequest(
        @NotNull(message = "Trucks are required")
        List<@Valid TruckStops> trucks
) {
    public record TruckStops(
            @NotNull(message = "Plan truck is required")
            Long planTruckId,

            @NotNull(message = "Stops are required")
            List<Long> stopIds
    ) {
    }
}