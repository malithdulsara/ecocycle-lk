package lk.ecocycle.backend.routing;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CollectionPointRepository extends JpaRepository<CollectionPoint, Long> {

    // Oldest first: the order the council entered them, which is the "current route" we compare with
    List<CollectionPoint> findByWardIdOrderByIdAsc(Long wardId);

    List<CollectionPoint> findByWardIdAndActiveTrueOrderByIdAsc(Long wardId);
}