package lk.ecocycle.backend.routing.dto;

import lk.ecocycle.backend.routing.PlanStatus;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public record RoutePlanResponse(
        Long id,
        LocalDate planDate,
        PlanStatus status,
        Long wardId,
        String wardName,
        Long councilId,
        String councilName,
        Long wasteTypeId,         // null = all waste types
        String wasteTypeName,
        SiteResponse depot,
        SiteResponse disposalSite, // null = back to the depot
        int shiftMinutes,
        double totalDistanceKm,
        int totalMinutes,
        // The same stops in list order (the "current route"), to show what was saved
        double baselineDistanceKm,
        int baselineMinutes,
        int stopCount,
        String createdByName,
        Instant createdAt,
        Instant publishedAt,
        List<PlanTruckResponse> trucks,
        List<StopResponse> unassigned
) {
}