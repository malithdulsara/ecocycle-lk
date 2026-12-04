package lk.ecocycle.backend.analytics.dto;

import java.util.List;

// Reward programme metrics for the period (SRS FR-AN-04)
public record RecyclingStats(
        int activeParticipants,   // households with at least one credited drop-off
        int dropOffs,
        int pendingReview,
        double recycledKg,
        long pointsIssued,
        long pointsRedeemed,
        List<MaterialRow> materials,
        List<CentreRow> topCentres,
        List<DailyKg> daily
) {

    public record MaterialRow(Long wasteTypeId, String name, String color, double kg, long points) {
    }

    public record CentreRow(Long centreId, String name, int dropOffs, double kg, long points) {
    }

    public record DailyKg(String date, double kg, long points) {
    }
}