package lk.ecocycle.backend.routing.optimizer;

import org.locationtech.jts.geom.Point;

public record GeoPoint(double latitude, double longitude) {

    // PostGIS point: x = longitude, y = latitude
    public static GeoPoint of(Point point) {
        return new GeoPoint(point.getY(), point.getX());
    }
}