package lk.ecocycle.backend.classification;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface ClassificationRepository extends JpaRepository<Classification, Long> {

    @EntityGraph(attributePaths = {"user", "predictedType", "correctedType"})
    Optional<Classification> findWithDetailsByIdAndUserId(Long id, Long userId);

    // A user's own photos, newest first
    @EntityGraph(attributePaths = {"user", "predictedType", "correctedType"})
    List<Classification> findTop20ByUserIdOrderByCreatedAtDesc(Long userId);

    // Admin: the latest photos
    @EntityGraph(attributePaths = {"user", "predictedType", "correctedType"})
    List<Classification> findTop200ByOrderByCreatedAtDesc();

    // Admin: photos where the user said the AI was wrong
    @EntityGraph(attributePaths = {"user", "predictedType", "correctedType"})
    @Query("""
            SELECT c FROM Classification c
            WHERE c.correctedType IS NOT NULL AND c.correctedType <> c.predictedType
            ORDER BY c.createdAt DESC
            LIMIT 200
            """)
    List<Classification> findLatestWrongPredictions();

    long countByCreatedAtAfter(Instant from);

    @Query("SELECT COUNT(c) FROM Classification c WHERE c.correctedType IS NOT NULL AND c.correctedType <> c.predictedType")
    long countWrongPredictions();

    @Query("SELECT COUNT(c) FROM Classification c WHERE c.shareForTraining = true")
    long countSharedForTraining();

    @Query("SELECT AVG(c.confidence) FROM Classification c WHERE c.createdAt >= :from")
    Double averageConfidenceSince(@Param("from") Instant from);
}