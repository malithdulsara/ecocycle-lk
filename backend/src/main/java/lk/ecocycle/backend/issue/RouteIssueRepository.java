package lk.ecocycle.backend.issue;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface RouteIssueRepository extends JpaRepository<RouteIssue, Long> {

    @EntityGraph(attributePaths = {"driver", "route", "route.truck", "pickup", "ward", "ward.council", "resolvedBy"})
    Optional<RouteIssue> findWithDetailsById(Long id);

    // A driver's own reports, newest first
    @EntityGraph(attributePaths = {"driver", "route", "route.truck", "pickup", "ward", "ward.council", "resolvedBy"})
    List<RouteIssue> findTop30ByDriverIdOrderByCreatedAtDesc(Long driverId);

    @EntityGraph(attributePaths = {"driver", "route", "route.truck", "pickup", "ward", "ward.council", "resolvedBy"})
    List<RouteIssue> findByStatusOrderByCreatedAtDesc(RouteIssueStatus status);

    @EntityGraph(attributePaths = {"driver", "route", "route.truck", "pickup", "ward", "ward.council", "resolvedBy"})
    List<RouteIssue> findTop200ByOrderByCreatedAtDesc();
}