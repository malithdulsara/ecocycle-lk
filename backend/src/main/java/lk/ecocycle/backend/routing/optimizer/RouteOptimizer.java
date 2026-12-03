package lk.ecocycle.backend.routing.optimizer;

import com.google.ortools.Loader;
import com.google.ortools.constraintsolver.Assignment;
import com.google.ortools.constraintsolver.FirstSolutionStrategy;
import com.google.ortools.constraintsolver.LocalSearchMetaheuristic;
import com.google.ortools.constraintsolver.RoutingIndexManager;
import com.google.ortools.constraintsolver.RoutingModel;
import com.google.ortools.constraintsolver.RoutingSearchParameters;
import com.google.ortools.constraintsolver.main;
import com.google.protobuf.Duration;
import lk.ecocycle.backend.common.exception.BadRequestException;
import lk.ecocycle.backend.routing.RoutingProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

// Finds short routes for several trucks with Google OR-Tools (a "capacitated vehicle routing problem").
// Every truck starts at the depot and ends at the disposal site. It respects each truck's capacity and
// the shift length. Stops that do not fit anywhere are left out (returned as "unassigned").
@Component
public class RouteOptimizer {

    private static final Logger log = LoggerFactory.getLogger(RouteOptimizer.class);

    // Cost of leaving a stop out. Much bigger than any route, so a stop is only dropped when it cannot fit.
    private static final long DROP_PENALTY = 100_000_000L;

    // Node numbers inside the solver: 0 = depot, 1 = end, 2.. = stops
    private static final int START_NODE = 0;
    private static final int END_NODE = 1;
    private static final int FIRST_STOP_NODE = 2;

    private static volatile boolean nativeLoaded = false;

    private final TravelModel travel;
    private final RoutingProperties properties;

    public RouteOptimizer(TravelModel travel, RoutingProperties properties) {
        this.travel = travel;
        this.properties = properties;
    }

    // OR-Tools is C++ inside. This loads its native library once.
    private static synchronized void loadNative() {
        if (!nativeLoaded) {
            Loader.loadNativeLibraries();
            nativeLoaded = true;
        }
    }

    public OptimizationResult solve(OptimizationProblem problem) {
        int stopCount = problem.stops().size();
        int truckCount = problem.capacitiesKg().size();
        if (stopCount == 0 || truckCount == 0) {
            return new OptimizationResult(emptyRoutes(truckCount), List.of());
        }
        loadNative();

        // All places in solver order
        List<GeoPoint> nodes = new ArrayList<>();
        nodes.add(problem.start());
        nodes.add(problem.end());
        nodes.addAll(problem.stops());
        int n = nodes.size();

        // Distance (m) and time (s) between every pair, worked out once
        long[][] distance = new long[n][n];
        long[][] time = new long[n][n];
        for (int i = 0; i < n; i++) {
            for (int j = 0; j < n; j++) {
                if (i != j) {
                    distance[i][j] = travel.distanceM(nodes.get(i), nodes.get(j));
                    // Time from a stop = loading time there + driving to the next place
                    long service = i >= FIRST_STOP_NODE ? travel.serviceSeconds() : 0;
                    time[i][j] = service + travel.driveSeconds(distance[i][j]);
                }
            }
        }
        long[] demand = new long[n];
        for (int s = 0; s < stopCount; s++) {
            demand[FIRST_STOP_NODE + s] = problem.stopLoadsKg().get(s);
        }

        int[] starts = new int[truckCount];
        int[] ends = new int[truckCount];
        long[] capacities = new long[truckCount];
        for (int t = 0; t < truckCount; t++) {
            starts[t] = START_NODE;
            ends[t] = END_NODE;
            capacities[t] = problem.capacitiesKg().get(t);
        }

        RoutingIndexManager manager = new RoutingIndexManager(n, truckCount, starts, ends);
        RoutingModel routing = new RoutingModel(manager);

        // 1) Shortest total distance
        int distanceCallback = routing.registerTransitCallback((long from, long to) ->
                distance[manager.indexToNode(from)][manager.indexToNode(to)]);
        routing.setArcCostEvaluatorOfAllVehicles(distanceCallback);

        // 2) A truck cannot carry more than its capacity
        int demandCallback = routing.registerUnaryTransitCallback((long from) -> demand[manager.indexToNode(from)]);
        routing.addDimensionWithVehicleCapacity(demandCallback, 0, capacities, true, "Capacity");

        // 3) A route cannot be longer than the shift
        int timeCallback = routing.registerTransitCallback((long from, long to) ->
                time[manager.indexToNode(from)][manager.indexToNode(to)]);
        routing.addDimension(timeCallback, 0, problem.shiftMinutes() * 60L, true, "Time");

        // 4) A stop may be left out (at a big cost) when it does not fit
        for (int node = FIRST_STOP_NODE; node < n; node++) {
            routing.addDisjunction(new long[]{manager.nodeToIndex(node)}, DROP_PENALTY);
        }

        RoutingSearchParameters parameters = main.defaultRoutingSearchParameters().toBuilder()
                .setFirstSolutionStrategy(FirstSolutionStrategy.Value.PATH_CHEAPEST_ARC)
                .setLocalSearchMetaheuristic(LocalSearchMetaheuristic.Value.GUIDED_LOCAL_SEARCH)
                .setTimeLimit(Duration.newBuilder().setSeconds(properties.timeLimitSeconds()).build())
                .build();

        long startedAt = System.currentTimeMillis();
        Assignment solution = routing.solveWithParameters(parameters);
        log.info("Route optimization: {} stops, {} trucks, {} ms", stopCount, truckCount,
                System.currentTimeMillis() - startedAt);
        if (solution == null) {
            throw new BadRequestException("Could not find routes. Try more trucks or a longer shift.");
        }

        // Read each truck's stops in order
        List<List<Integer>> routes = new ArrayList<>();
        boolean[] visited = new boolean[stopCount];
        for (int t = 0; t < truckCount; t++) {
            List<Integer> route = new ArrayList<>();
            long index = solution.value(routing.nextVar(routing.start(t)));
            while (!routing.isEnd(index)) {
                int stop = manager.indexToNode(index) - FIRST_STOP_NODE;
                route.add(stop);
                visited[stop] = true;
                index = solution.value(routing.nextVar(index));
            }
            routes.add(route);
        }
        List<Integer> unassigned = new ArrayList<>();
        for (int s = 0; s < stopCount; s++) {
            if (!visited[s]) {
                unassigned.add(s);
            }
        }
        return new OptimizationResult(routes, unassigned);
    }

    // The "current route" to compare with: stops in the order they are listed, filling one truck after another
    public OptimizationResult listOrder(OptimizationProblem problem) {
        int truckCount = problem.capacitiesKg().size();
        List<List<Integer>> routes = emptyRoutes(truckCount);
        if (truckCount == 0) {
            return new OptimizationResult(routes, List.of());
        }
        int truck = 0;
        long load = 0;
        for (int s = 0; s < problem.stops().size(); s++) {
            int stopLoad = problem.stopLoadsKg().get(s);
            boolean full = load + stopLoad > problem.capacitiesKg().get(truck);
            if (full && truck < truckCount - 1 && !routes.get(truck).isEmpty()) {
                truck++;
                load = 0;
            }
            routes.get(truck).add(s);
            load += stopLoad;
        }
        return new OptimizationResult(routes, List.of());
    }

    private static List<List<Integer>> emptyRoutes(int truckCount) {
        List<List<Integer>> routes = new ArrayList<>();
        for (int t = 0; t < truckCount; t++) {
            routes.add(new ArrayList<>());
        }
        return routes;
    }
}