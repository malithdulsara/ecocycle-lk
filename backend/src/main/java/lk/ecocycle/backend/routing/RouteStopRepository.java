package lk.ecocycle.backend.routing;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RouteStopRepository extends JpaRepository<RouteStop, Long> {

    @EntityGraph(attributePaths = "pickupRequest")
    List<RouteStop> findByPlanTruckIdOrderBySequenceAsc(Long planTruckId);
}