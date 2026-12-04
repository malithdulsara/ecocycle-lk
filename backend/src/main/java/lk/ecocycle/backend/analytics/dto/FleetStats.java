package lk.ecocycle.backend.analytics.dto;

import java.util.List;

// Fleet metrics for the period (SRS FR-AN-05)
public record FleetStats(
        int trips,                 // finished routes
        double distanceKm,
        double fuelLitres,         // estimate: distance / km per litre
        double collectedKg,
        int optimizedPlans,        // published route plans
        double optimizedKm,        // their planned distance
        double baselineKm,         // the same stops without optimization
        double savedKm,
        double savedPercent,
        List<TruckRow> trucks
) {

    public record TruckRow(
            Long truckId,
            String registrationNumber,
            int trips,
            double distanceKm,
            double fuelLitres,
            double collectedKg
    ) {
    }
}