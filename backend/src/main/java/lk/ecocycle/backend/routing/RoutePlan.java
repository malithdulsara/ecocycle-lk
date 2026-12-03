package lk.ecocycle.backend.routing;

import jakarta.persistence.CascadeType;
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
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lk.ecocycle.backend.user.User;
import lk.ecocycle.backend.ward.Ward;
import lk.ecocycle.backend.wastetype.WasteType;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

// One optimization of one ward on one day (SRS FR-RO-02)
@Entity
@Table(name = "route_plans")
public class RoutePlan {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "plan_date", nullable = false)
    private LocalDate planDate;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ward_id", nullable = false)
    private Ward ward;

    // null = all waste types
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "waste_type_id")
    private WasteType wasteType;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "depot_id", nullable = false)
    private RouteSite depot;

    // null = the trucks go back to the depot
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "disposal_site_id")
    private RouteSite disposalSite;

    @Column(name = "shift_minutes", nullable = false)
    private int shiftMinutes;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private PlanStatus status = PlanStatus.DRAFT;

    @Column(name = "total_distance_m", nullable = false)
    private int totalDistanceM;

    @Column(name = "total_minutes", nullable = false)
    private int totalMinutes;

    @Column(name = "baseline_distance_m", nullable = false)
    private int baselineDistanceM;

    @Column(name = "baseline_minutes", nullable = false)
    private int baselineMinutes;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "created_by", nullable = false)
    private User createdBy;

    @Column(name = "published_at")
    private Instant publishedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @OneToMany(mappedBy = "plan", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id ASC")
    private List<PlanTruck> trucks = new ArrayList<>();

    @OneToMany(mappedBy = "plan", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("sequence ASC, id ASC")
    private List<RouteStop> stops = new ArrayList<>();

    @PrePersist
    void onCreate() {
        createdAt = Instant.now();
        updatedAt = createdAt;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }

    public void addTruck(PlanTruck truck) {
        truck.setPlan(this);
        trucks.add(truck);
    }

    public void addStop(RouteStop stop) {
        stop.setPlan(this);
        stops.add(stop);
    }

    public Long getId() { return id; }

    public LocalDate getPlanDate() { return planDate; }
    public void setPlanDate(LocalDate planDate) { this.planDate = planDate; }

    public Ward getWard() { return ward; }
    public void setWard(Ward ward) { this.ward = ward; }

    public WasteType getWasteType() { return wasteType; }
    public void setWasteType(WasteType wasteType) { this.wasteType = wasteType; }

    public RouteSite getDepot() { return depot; }
    public void setDepot(RouteSite depot) { this.depot = depot; }

    public RouteSite getDisposalSite() { return disposalSite; }
    public void setDisposalSite(RouteSite disposalSite) { this.disposalSite = disposalSite; }

    public int getShiftMinutes() { return shiftMinutes; }
    public void setShiftMinutes(int shiftMinutes) { this.shiftMinutes = shiftMinutes; }

    public PlanStatus getStatus() { return status; }
    public void setStatus(PlanStatus status) { this.status = status; }

    public int getTotalDistanceM() { return totalDistanceM; }
    public void setTotalDistanceM(int totalDistanceM) { this.totalDistanceM = totalDistanceM; }

    public int getTotalMinutes() { return totalMinutes; }
    public void setTotalMinutes(int totalMinutes) { this.totalMinutes = totalMinutes; }

    public int getBaselineDistanceM() { return baselineDistanceM; }
    public void setBaselineDistanceM(int baselineDistanceM) { this.baselineDistanceM = baselineDistanceM; }

    public int getBaselineMinutes() { return baselineMinutes; }
    public void setBaselineMinutes(int baselineMinutes) { this.baselineMinutes = baselineMinutes; }

    public User getCreatedBy() { return createdBy; }
    public void setCreatedBy(User createdBy) { this.createdBy = createdBy; }

    public Instant getPublishedAt() { return publishedAt; }
    public void setPublishedAt(Instant publishedAt) { this.publishedAt = publishedAt; }

    public Instant getCreatedAt() { return createdAt; }

    public List<PlanTruck> getTrucks() { return trucks; }

    public List<RouteStop> getStops() { return stops; }
}