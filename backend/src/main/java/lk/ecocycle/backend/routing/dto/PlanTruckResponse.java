package lk.ecocycle.backend.routing.dto;

import java.util.List;

public record PlanTruckResponse(
        Long id,                  // plan truck id (used when moving stops)
        Long truckId,
        String registrationNumber,
        int capacityKg,
        Long driverId,
        String driverName,
        double distanceKm,
        int minutes,
        int loadKg,
        boolean overCapacity,     // more load than the truck can carry (after a manual change)
        boolean overShift,        // longer than the shift (after a manual change)
        Long collectionRouteId,   // the driver's route, after publishing
        List<StopResponse> stops
) {
}