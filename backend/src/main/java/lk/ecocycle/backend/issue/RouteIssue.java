package lk.ecocycle.backend.issue;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lk.ecocycle.backend.pickup.PickupRequest;
import lk.ecocycle.backend.truck.CollectionRoute;
import lk.ecocycle.backend.user.User;
import lk.ecocycle.backend.ward.Ward;
import org.locationtech.jts.geom.Point;

import java.time.Instant;

// A problem a driver reported from the road
@Entity
@Table(name = "route_issues")
public class RouteIssue {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "driver_id", nullable = false)
    private User driver;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "route_id")
    private CollectionRoute route;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "pickup_id")
    private PickupRequest pickup;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ward_id")
    private Ward ward;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private RouteIssueType type;

    @Column(nullable = false, length = 1000)
    private String description;

    @Column(columnDefinition = "geometry(Point, 4326)")
    private Point location;

    @Column(name = "photo_file_name", length = 100)
    private String photoFileName;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private RouteIssueStatus status = RouteIssueStatus.OPEN;

    @Column(name = "resolution_note", length = 500)
    private String resolutionNote;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "resolved_by")
    private User resolvedBy;

    @Column(name = "resolved_at")
    private Instant resolvedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        createdAt = Instant.now();
    }

    public Long getId() { return id; }

    public User getDriver() { return driver; }

    public void setDriver(User driver) { this.driver = driver; }

    public CollectionRoute getRoute() { return route; }

    public void setRoute(CollectionRoute route) { this.route = route; }

    public PickupRequest getPickup() { return pickup; }

    public void setPickup(PickupRequest pickup) { this.pickup = pickup; }

    public Ward getWard() { return ward; }

    public void setWard(Ward ward) { this.ward = ward; }

    public RouteIssueType getType() { return type; }

    public void setType(RouteIssueType type) { this.type = type; }

    public String getDescription() { return description; }

    public void setDescription(String description) { this.description = description; }

    public Point getLocation() { return location; }

    public void setLocation(Point location) { this.location = location; }

    public String getPhotoFileName() { return photoFileName; }

    public void setPhotoFileName(String photoFileName) { this.photoFileName = photoFileName; }

    public RouteIssueStatus getStatus() { return status; }

    public void setStatus(RouteIssueStatus status) { this.status = status; }

    public String getResolutionNote() { return resolutionNote; }

    public void setResolutionNote(String resolutionNote) { this.resolutionNote = resolutionNote; }

    public User getResolvedBy() { return resolvedBy; }

    public void setResolvedBy(User resolvedBy) { this.resolvedBy = resolvedBy; }

    public Instant getResolvedAt() { return resolvedAt; }

    public void setResolvedAt(Instant resolvedAt) { this.resolvedAt = resolvedAt; }

    public Instant getCreatedAt() { return createdAt; }
}