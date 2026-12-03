package lk.ecocycle.backend.routing.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.util.List;

public record RoutePlanRequest(
        @NotNull(message = "Date is required")
        LocalDate planDate,

        @NotNull(message = "Ward is required")
        Long wardId,

        // null = special pickups of every waste type
        Long wasteTypeId,

        @NotNull(message = "Depot is required")
        Long depotId,

        // null = trucks go back to the depot
        Long disposalSiteId,

        // null = 8 hours
        @Min(value = 60, message = "Shift must be at least 60 minutes")
        @Max(value = 720, message = "Shift can be at most 12 hours")
        Integer shiftMinutes,

        @NotEmpty(message = "Add at least one truck")
        List<@Valid PlanTruckRequest> trucks
) {
}