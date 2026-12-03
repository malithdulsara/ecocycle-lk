package lk.ecocycle.backend.routing.optimizer;

import lk.ecocycle.backend.routing.RoutingProperties;
import org.springframework.stereotype.Component;

import java.util.List;

// Estimates road distance and time between two places.
// No road map is used: straight-line distance x road factor, at an average town speed.
// (Later this can be swapped for real road distances from OSRM or Google Distance Matrix.)
@Component
public class TravelModel {

    private static final double EARTH_RADIUS_M = 6_371_000;

    private final RoutingProperties properties;

    public TravelModel(RoutingProperties properties) {
        this.properties = properties;
    }

    // Estimated road distance in metres
    public long distanceM(GeoPoint a, GeoPoint b) {
        double lat1 = Math.toRadians(a.latitude());
        double lat2 = Math.toRadians(b.latitude());
        double dLat = lat2 - lat1;
        double dLng = Math.toRadians(b.longitude() - a.longitude());
        double h = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
        double straight = 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
        return Math.round(straight * properties.roadFactor());
    }

    // Seconds to drive that many metres
    public long driveSeconds(long distanceM) {
        double metresPerSecond = properties.averageSpeedKmh() * 1000 / 3600;
        return Math.round(distanceM / metresPerSecond);
    }

    public long serviceSeconds() {
        return properties.serviceMinutesPerStop() * 60L;
    }

    // start -> every stop in this order -> end
    public RouteMetrics measure(GeoPoint start, List<GeoPoint> stops, GeoPoint end) {
        if (stops.isEmpty()) {
            return RouteMetrics.ZERO;
        }
        long distance = 0;
        GeoPoint previous = start;
        for (GeoPoint stop : stops) {
            distance += distanceM(previous, stop);
            previous = stop;
        }
        distance += distanceM(previous, end);
        long seconds = driveSeconds(distance) + stops.size() * serviceSeconds();
        return new RouteMetrics((int) distance, (int) Math.round(seconds / 60.0));
    }
}