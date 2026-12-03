package lk.ecocycle.backend.routing;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lk.ecocycle.backend.ward.Ward;
import org.locationtech.jts.geom.Point;

import java.time.Instant;

// A place in a ward where the truck stops to collect (SRS FR-RO-01)
@Entity
@Table(name = "collection_points")
public class CollectionPoint {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ward_id", nullable = false)
    private Ward ward;

    @Column(nullable = false, length = 150)
    private String name;

    @Column(nullable = false, columnDefinition = "geometry(Point, 4326)")
    private Point location;

    @Column(name = "estimated_kg", nullable = false)
    private int estimatedKg;

    @Column(nullable = false)
    private boolean active = true;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    void onCreate() {
        createdAt = Instant.now();
        updatedAt = createdAt;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }

    public Long getId() { return id; }

    public Ward getWard() { return ward; }
    public void setWard(Ward ward) { this.ward = ward; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public Point getLocation() { return location; }
    public void setLocation(Point location) { this.location = location; }

    public int getEstimatedKg() { return estimatedKg; }
    public void setEstimatedKg(int estimatedKg) { this.estimatedKg = estimatedKg; }

    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}