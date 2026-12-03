package lk.ecocycle.backend.routing;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RouteSiteRepository extends JpaRepository<RouteSite, Long> {

    @EntityGraph(attributePaths = "council")
    List<RouteSite> findByCouncilIdOrderBySiteTypeAscNameAsc(Long councilId);
}