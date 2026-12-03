package lk.ecocycle.backend.routing;

import org.springframework.boot.context.properties.ConfigurationProperties;

// Settings under "app.routing" in application.yml
@ConfigurationProperties(prefix = "app.routing")
public record RoutingProperties(
        double averageSpeedKmh,      // how fast a garbage truck moves in town, on average
        double roadFactor,           // roads are longer than a straight line: 1.3 = 30% longer
        int serviceMinutesPerStop,   // time to stop and load at one stop
        int pickupLoadKg,            // load to expect from one special pickup
        int timeLimitSeconds         // the optimizer stops searching after this many seconds
) {
}