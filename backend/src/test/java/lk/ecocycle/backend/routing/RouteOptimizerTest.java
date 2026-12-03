package lk.ecocycle.backend.routing;

import lk.ecocycle.backend.routing.optimizer.GeoPoint;
import lk.ecocycle.backend.routing.optimizer.OptimizationProblem;
import lk.ecocycle.backend.routing.optimizer.OptimizationResult;
import lk.ecocycle.backend.routing.optimizer.RouteMetrics;
import lk.ecocycle.backend.routing.optimizer.RouteOptimizer;
import lk.ecocycle.backend.routing.optimizer.TravelModel;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Random;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

// Checks the optimizer without a database: run with  mvnw test -Dtest=RouteOptimizerTest
class RouteOptimizerTest {

    private final RoutingProperties properties = new RoutingProperties(20, 1.3, 3, 100, 5);
    private final TravelModel travel = new TravelModel(properties);
    private final RouteOptimizer optimizer = new RouteOptimizer(travel, properties);

    private static final GeoPoint DEPOT = new GeoPoint(6.9000, 79.8600);

    // 40 random stops around Colombo, in a random order
    private List<GeoPoint> randomStops(int count) {
        Random random = new Random(42);
        List<GeoPoint> stops = new ArrayList<>();
        for (int i = 0; i < count; i++) {
            stops.add(new GeoPoint(6.88 + random.nextDouble() * 0.05, 79.85 + random.nextDouble() * 0.03));
        }
        Collections.shuffle(stops, random);
        return stops;
    }

    private RouteMetrics total(OptimizationResult result, List<GeoPoint> stops) {
        RouteMetrics total = RouteMetrics.ZERO;
        for (List<Integer> route : result.routes()) {
            total = total.plus(travel.measure(DEPOT, route.stream().map(stops::get).toList(), DEPOT));
        }
        return total;
    }

    @Test
    void visitsEveryStopAndBeatsListOrder() {
        List<GeoPoint> stops = randomStops(40);
        List<Integer> loads = Collections.nCopies(stops.size(), 50);
        OptimizationProblem problem = new OptimizationProblem(DEPOT, DEPOT, stops, loads, List.of(1500, 1500), 480);

        OptimizationResult result = optimizer.solve(problem);

        assertTrue(result.unassigned().isEmpty());
        assertEquals(40, result.routes().stream().mapToInt(List::size).sum());
        int optimized = total(result, stops).distanceM();
        int listOrder = total(optimizer.listOrder(problem), stops).distanceM();
        assertTrue(optimized < listOrder, "optimized " + optimized + " m should be shorter than " + listOrder + " m");
    }

    @Test
    void respectsTruckCapacity() {
        List<GeoPoint> stops = randomStops(10);
        List<Integer> loads = Collections.nCopies(stops.size(), 100);
        // Two trucks of 300 kg can carry only 6 of the 10 stops
        OptimizationProblem problem = new OptimizationProblem(DEPOT, DEPOT, stops, loads, List.of(300, 300), 480);

        OptimizationResult result = optimizer.solve(problem);

        result.routes().forEach(route -> assertTrue(route.size() <= 3));
        assertEquals(4, result.unassigned().size());
    }
}