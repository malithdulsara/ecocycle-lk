package lk.ecocycle.backend.routing;

import lk.ecocycle.backend.routing.dto.PlanLayoutRequest;
import lk.ecocycle.backend.routing.dto.RoutePlanRequest;
import lk.ecocycle.backend.routing.dto.RoutePlanResponse;
import lk.ecocycle.backend.routing.dto.StopResponse;

import java.time.LocalDate;
import java.util.List;

public interface RoutePlanService {

    // ----- Council officer / admin -----

    List<RoutePlanResponse> getByDate(LocalDate date);

    RoutePlanResponse getById(Long planId);

    // Runs the optimizer and saves the result as a DRAFT plan
    RoutePlanResponse create(Long officerId, RoutePlanRequest request);

    // Manual changes: move stops between trucks, change the order, leave stops out
    RoutePlanResponse updateLayout(Long planId, PlanLayoutRequest request);

    // Makes a route for every truck and sends it to the drivers
    RoutePlanResponse publish(Long planId);

    void delete(Long planId);

    // ----- Driver -----

    // The stops of a driver's route in driving order (empty if the route was planned by hand)
    List<StopResponse> getRouteStops(Long userId, boolean staff, Long routeId);

    StopResponse completeStop(Long driverId, Long routeId, Long stopId);
}