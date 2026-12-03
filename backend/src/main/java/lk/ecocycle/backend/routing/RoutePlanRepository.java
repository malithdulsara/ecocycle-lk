package lk.ecocycle.backend.routing;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface RoutePlanRepository extends JpaRepository<RoutePlan, Long> {

    @EntityGraph(attributePaths = {"ward", "ward.council", "wasteType", "depot", "disposalSite", "createdBy"})
    Optional<RoutePlan> findWithDetailsById(Long id);

    @EntityGraph(attributePaths = {"ward", "ward.council", "wasteType", "depot", "disposalSite", "createdBy"})
    List<RoutePlan> findByPlanDateOrderByIdDesc(LocalDate planDate);

    boolean existsByWardIdAndPlanDateAndStatus(Long wardId, LocalDate planDate, PlanStatus status);

    boolean existsByDepotIdOrDisposalSiteId(Long depotId, Long disposalSiteId);
}