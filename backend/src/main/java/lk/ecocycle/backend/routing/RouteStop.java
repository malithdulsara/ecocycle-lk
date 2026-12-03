package lk.ecocycle.backend.routing;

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
import jakarta.persistence.Table;
import lk.ecocycle.backend.pickup.PickupRequest;
import org.locationtech.jts.geom.Point;

import java.time.Instant;

// One stop of a plan. planTruck = null means no truck could fit it in (unassigned)
@Entity
@Table(name = "route_stops")
public class RouteStop {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "plan_id", nullable = false)
    private RoutePlan plan;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "plan_truck_id")
    private PlanTruck planTruck;

    // 1, 2, 3 ... inside the truck's route (0 for unassigned stops)
    @Column(nullable = false)
    private int sequence;

    @Enumerated(EnumType.STRING)
    @Column(name = "stop_type", nullable = false, length = 20)
    private StopType stopType;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "collection_point_id")
    private CollectionPoint collectionPoint;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "pickup_request_id")
    private PickupRequest pickupRequest;

    @Column(nullable = false, length = 400)
    private String name;

    @Column(nullable = false, columnDefinition = "geometry(Point, 4326)")
    private Point location;

    @Column(name = "load_kg", nullable = false)
    private int loadKg;

    @Column(name = "completed_at")
    private Instant completedAt;

    public Long getId() { return id; }

    public RoutePlan getPlan() { return plan; }
    public void setPlan(RoutePlan plan) { this.plan = plan; }

    public PlanTruck getPlanTruck() { return planTruck; }
    public void setPlanTruck(PlanTruck planTruck) { this.planTruck = planTruck; }

    public int getSequence() { return sequence; }
    public void setSequence(int sequence) { this.sequence = sequence; }

    public StopType getStopType() { return stopType; }
    public void setStopType(StopType stopType) { this.stopType = stopType; }

    public CollectionPoint getCollectionPoint() { return collectionPoint; }
    public void setCollectionPoint(CollectionPoint collectionPoint) { this.collectionPoint = collectionPoint; }

    public PickupRequest getPickupRequest() { return pickupRequest; }
    public void setPickupRequest(PickupRequest pickupRequest) { this.pickupRequest = pickupRequest; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public Point getLocation() { return location; }
    public void setLocation(Point location) { this.location = location; }

    public int getLoadKg() { return loadKg; }
    public void setLoadKg(int loadKg) { this.loadKg = loadKg; }

    public Instant getCompletedAt() { return completedAt; }
    public void setCompletedAt(Instant completedAt) { this.completedAt = completedAt; }
}