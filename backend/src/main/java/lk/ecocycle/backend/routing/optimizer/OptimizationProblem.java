package lk.ecocycle.backend.routing.optimizer;

import java.util.List;

// What the optimizer gets: where trucks start and finish, the stops, and each truck's capacity
public record OptimizationProblem(
        GeoPoint start,              // the depot
        GeoPoint end,                // the disposal site (or the depot again)
        List<GeoPoint> stops,
        List<Integer> stopLoadsKg,   // same order as stops
        List<Integer> capacitiesKg,  // one per truck
        int shiftMinutes             // no truck may take longer than this
) {
}