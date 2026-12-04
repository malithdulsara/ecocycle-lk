package lk.ecocycle.backend.analytics;

import java.time.LocalDate;

// What the dashboard is looking at. Every id is optional (null = all).
public record AnalyticsFilter(
        LocalDate from,
        LocalDate to,
        Long councilId,
        Long wardId,
        Long wasteTypeId,
        Long truckId
) {
}