package lk.ecocycle.backend.routing;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface PlanTruckRepository extends JpaRepository<PlanTruck, Long> {

    // The plan truck behind a driver's route (empty = the route was planned by hand, without stops)
    Optional<PlanTruck> findFirstByCollectionRouteIdOrderByIdDesc(Long collectionRouteId);
}