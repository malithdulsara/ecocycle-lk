package lk.ecocycle.backend.routing;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lk.ecocycle.backend.truck.CollectionRoute;
import lk.ecocycle.backend.truck.Truck;
import lk.ecocycle.backend.user.User;

// One truck (and its driver) inside a plan
@Entity
@Table(name = "route_plan_trucks")
public class PlanTruck {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "plan_id", nullable = false)
    private RoutePlan plan;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "truck_id", nullable = false)
    private Truck truck;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "driver_id", nullable = false)
    private User driver;

    @Column(name = "distance_m", nullable = false)
    private int distanceM;

    @Column(nullable = false)
    private int minutes;

    @Column(name = "load_kg", nullable = false)
    private int loadKg;

    // Made when the plan is published
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "collection_route_id")
    private CollectionRoute collectionRoute;

    public Long getId() { return id; }

    public RoutePlan getPlan() { return plan; }
    public void setPlan(RoutePlan plan) { this.plan = plan; }

    public Truck getTruck() { return truck; }
    public void setTruck(Truck truck) { this.truck = truck; }

    public User getDriver() { return driver; }
    public void setDriver(User driver) { this.driver = driver; }

    public int getDistanceM() { return distanceM; }
    public void setDistanceM(int distanceM) { this.distanceM = distanceM; }

    public int getMinutes() { return minutes; }
    public void setMinutes(int minutes) { this.minutes = minutes; }

    public int getLoadKg() { return loadKg; }
    public void setLoadKg(int loadKg) { this.loadKg = loadKg; }

    public CollectionRoute getCollectionRoute() { return collectionRoute; }
    public void setCollectionRoute(CollectionRoute collectionRoute) { this.collectionRoute = collectionRoute; }
}