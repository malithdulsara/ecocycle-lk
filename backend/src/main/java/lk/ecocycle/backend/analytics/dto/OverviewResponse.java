package lk.ecocycle.backend.analytics.dto;

import java.util.List;

// Collections, tonnage and recycling for the period (SRS FR-AN-01, FR-AN-02)
public record OverviewResponse(
        Kpis kpis,
        List<DailyPoint> daily,
        List<WardRow> wards,
        List<WasteTypeRow> wasteTypes
) {

    public record Kpis(
            int scheduledCollections,   // ward collection days that were due (up to today)
            int completedCollections,   // of those, days a route in that ward was finished
            int missedCollections,
            double completionRate,      // completed / scheduled, in %
            int wardsServed,            // wards with at least one finished collection
            int wardsScheduled,         // wards with at least one collection day in the period
            double coverageRate,        // wardsServed / wardsScheduled, in %
            int routesCompleted,
            int pickupsCompleted,
            double tonnageKg,           // general waste collected (estimated from finished stops)
            double recycledKg,          // weighed at collection centres
            double recyclingRate,       // recycled / (collected + recycled), in %
            int complaints,
            int openComplaints
    ) {
    }

    public record DailyPoint(String date, int scheduled, int completed, double tonnageKg, double recycledKg) {
    }

    public record WardRow(
            Long wardId,
            String wardName,
            Long councilId,
            String councilName,
            int scheduled,
            int completed,
            double completionRate,
            double tonnageKg,
            double recycledKg,
            int complaints
    ) {
    }

    public record WasteTypeRow(Long wasteTypeId, String name, String color, double collectedKg, double recycledKg) {
    }
}