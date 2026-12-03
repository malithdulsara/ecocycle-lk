package lk.ecocycle.backend.routing.dto;

import lk.ecocycle.backend.routing.RouteStop;
import lk.ecocycle.backend.routing.StopType;

import java.time.Instant;

public record StopResponse(
        Long id,
        int sequence,
        StopType stopType,
        String name,
        double latitude,
        double longitude,
        int loadKg,
        Long pickupRequestId,
        Instant completedAt
) {
    public static StopResponse from(RouteStop stop) {
        return new StopResponse(
                stop.getId(),
                stop.getSequence(),
                stop.getStopType(),
                stop.getName(),
                stop.getLocation().getY(),
                stop.getLocation().getX(),
                stop.getLoadKg(),
                stop.getPickupRequest() == null ? null : stop.getPickupRequest().getId(),
                stop.getCompletedAt()
        );
    }
}