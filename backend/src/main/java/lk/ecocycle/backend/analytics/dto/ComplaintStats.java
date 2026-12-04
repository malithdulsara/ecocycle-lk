package lk.ecocycle.backend.analytics.dto;

import java.util.List;

// Complaint metrics for the period (SRS FR-AN-03)
public record ComplaintStats(
        int total,
        int open,          // not resolved or rejected yet
        int overdue,       // open and past the SLA deadline
        int resolved,
        int rejected,
        Double averageResolutionHours,   // null = nothing resolved yet
        Double slaCompliance,            // % handled on time, null = no deadline has passed yet
        List<CountRow> byCategory,
        List<CountRow> byStatus,
        List<DailyCount> daily
) {

    public record CountRow(String key, int count) {
    }

    public record DailyCount(String date, int opened, int resolved) {
    }
}