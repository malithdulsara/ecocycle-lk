package lk.ecocycle.backend.analytics;

import lk.ecocycle.backend.analytics.dto.ComplaintStats;
import lk.ecocycle.backend.analytics.dto.FleetStats;
import lk.ecocycle.backend.analytics.dto.OverviewResponse;
import lk.ecocycle.backend.analytics.dto.RecyclingStats;
import lk.ecocycle.backend.analytics.report.Report;

import java.time.LocalDate;

public interface AnalyticsService {

    // Fills in the default period (last 30 days) and checks the dates
    AnalyticsFilter resolveFilter(LocalDate from, LocalDate to, Long councilId, Long wardId,
                                  Long wasteTypeId, Long truckId);

    OverviewResponse getOverview(AnalyticsFilter filter);

    ComplaintStats getComplaints(AnalyticsFilter filter);

    RecyclingStats getRecycling(AnalyticsFilter filter);

    FleetStats getFleet(AnalyticsFilter filter);

    // recyclingOnly = a recycling company manager, who only sees the reward programme
    Report buildReport(AnalyticsFilter filter, boolean recyclingOnly);
}