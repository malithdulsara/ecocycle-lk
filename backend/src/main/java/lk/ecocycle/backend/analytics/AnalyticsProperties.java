package lk.ecocycle.backend.analytics;

import org.springframework.boot.context.properties.ConfigurationProperties;

// Settings under "app.analytics" in application.yml
@ConfigurationProperties(prefix = "app.analytics")
public record AnalyticsProperties(
        double kmPerLitre,   // fuel use of a loaded garbage truck in town, for the fuel estimate
        int maxRangeDays     // the longest period one report can cover
) {
}