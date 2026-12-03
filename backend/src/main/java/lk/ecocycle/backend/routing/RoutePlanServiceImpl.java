package lk.ecocycle.backend.routing;

import lk.ecocycle.backend.common.exception.BadRequestException;
import lk.ecocycle.backend.common.exception.ResourceNotFoundException;
import lk.ecocycle.backend.notification.NotificationService;
import lk.ecocycle.backend.notification.NotificationType;
import lk.ecocycle.backend.pickup.PickupRequest;
import lk.ecocycle.backend.pickup.PickupRequestRepository;
import lk.ecocycle.backend.pickup.PickupService;
import lk.ecocycle.backend.pickup.PickupStatus;
import lk.ecocycle.backend.pickup.dto.AssignDriverRequest;
import lk.ecocycle.backend.routing.dto.PlanLayoutRequest;
import lk.ecocycle.backend.routing.dto.PlanTruckRequest;
import lk.ecocycle.backend.routing.dto.PlanTruckResponse;
import lk.ecocycle.backend.routing.dto.RoutePlanRequest;
import lk.ecocycle.backend.routing.dto.RoutePlanResponse;
import lk.ecocycle.backend.routing.dto.SiteResponse;
import lk.ecocycle.backend.routing.dto.StopResponse;
import lk.ecocycle.backend.routing.optimizer.GeoPoint;
import lk.ecocycle.backend.routing.optimizer.OptimizationProblem;
import lk.ecocycle.backend.routing.optimizer.OptimizationResult;
import lk.ecocycle.backend.routing.optimizer.RouteMetrics;
import lk.ecocycle.backend.routing.optimizer.RouteOptimizer;
import lk.ecocycle.backend.routing.optimizer.TravelModel;
import lk.ecocycle.backend.truck.CollectionRoute;
import lk.ecocycle.backend.truck.CollectionRouteRepository;
import lk.ecocycle.backend.truck.RouteStatus;
import lk.ecocycle.backend.truck.Truck;
import lk.ecocycle.backend.truck.TruckRepository;
import lk.ecocycle.backend.user.Role;
import lk.ecocycle.backend.user.User;
import lk.ecocycle.backend.user.UserRepository;
import lk.ecocycle.backend.ward.Ward;
import lk.ecocycle.backend.ward.WardRepository;
import lk.ecocycle.backend.wastetype.WasteType;
import lk.ecocycle.backend.wastetype.WasteTypeRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

@Service
@Transactional
public class RoutePlanServiceImpl implements RoutePlanService {

    private static final ZoneId SRI_LANKA = ZoneId.of("Asia/Colombo");
    private static final int DEFAULT_SHIFT_MINUTES = 480;
    private static final Set<PickupStatus> PLANNABLE_PICKUPS = Set.of(PickupStatus.APPROVED, PickupStatus.ASSIGNED);

    private final RoutePlanRepository planRepository;
    private final PlanTruckRepository planTruckRepository;
    private final RouteStopRepository stopRepository;
    private final RouteSiteRepository siteRepository;
    private final CollectionPointRepository pointRepository;
    private final PickupRequestRepository pickupRepository;
    private final PickupService pickupService;
    private final WardRepository wardRepository;
    private final WasteTypeRepository wasteTypeRepository;
    private final TruckRepository truckRepository;
    private final UserRepository userRepository;
    private final CollectionRouteRepository routeRepository;
    private final NotificationService notificationService;
    private final RouteOptimizer optimizer;
    private final TravelModel travel;
    private final RoutingProperties properties;

    public RoutePlanServiceImpl(RoutePlanRepository planRepository,
                                PlanTruckRepository planTruckRepository,
                                RouteStopRepository stopRepository,
                                RouteSiteRepository siteRepository,
                                CollectionPointRepository pointRepository,
                                PickupRequestRepository pickupRepository,
                                PickupService pickupService,
                                WardRepository wardRepository,
                                WasteTypeRepository wasteTypeRepository,
                                TruckRepository truckRepository,
                                UserRepository userRepository,
                                CollectionRouteRepository routeRepository,
                                NotificationService notificationService,
                                RouteOptimizer optimizer,
                                TravelModel travel,
                                RoutingProperties properties) {
        this.planRepository = planRepository;
        this.planTruckRepository = planTruckRepository;
        this.stopRepository = stopRepository;
        this.siteRepository = siteRepository;
        this.pointRepository = pointRepository;
        this.pickupRepository = pickupRepository;
        this.pickupService = pickupService;
        this.wardRepository = wardRepository;
        this.wasteTypeRepository = wasteTypeRepository;
        this.truckRepository = truckRepository;
        this.userRepository = userRepository;
        this.routeRepository = routeRepository;
        this.notificationService = notificationService;
        this.optimizer = optimizer;
        this.travel = travel;
        this.properties = properties;
    }

    // ---------- Council officer / admin ----------

    @Override
    @Transactional(readOnly = true)
    public List<RoutePlanResponse> getByDate(LocalDate date) {
        return planRepository.findByPlanDateOrderByIdDesc(date).stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public RoutePlanResponse getById(Long planId) {
        return toResponse(find(planId));
    }

    @Override
    public RoutePlanResponse create(Long officerId, RoutePlanRequest request) {
        if (request.planDate().isBefore(today())) {
            throw new BadRequestException("Date cannot be in the past");
        }
        Ward ward = wardRepository.findById(request.wardId())
                .orElseThrow(() -> new ResourceNotFoundException("Ward not found"));
        Long councilId = ward.getCouncil().getId();

        WasteType wasteType = null;
        if (request.wasteTypeId() != null) {
            wasteType = wasteTypeRepository.findById(request.wasteTypeId())
                    .orElseThrow(() -> new ResourceNotFoundException("Waste type not found"));
        }
        RouteSite depot = findSite(request.depotId(), SiteType.DEPOT, councilId);
        RouteSite disposal = request.disposalSiteId() == null
                ? null
                : findSite(request.disposalSiteId(), SiteType.DISPOSAL, councilId);
        int shiftMinutes = request.shiftMinutes() == null ? DEFAULT_SHIFT_MINUTES : request.shiftMinutes();

        User officer = userRepository.findById(officerId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        RoutePlan plan = new RoutePlan();
        plan.setPlanDate(request.planDate());
        plan.setWard(ward);
        plan.setWasteType(wasteType);
        plan.setDepot(depot);
        plan.setDisposalSite(disposal);
        plan.setShiftMinutes(shiftMinutes);
        plan.setCreatedBy(officer);

        // Trucks and their drivers
        Set<Long> truckIds = new HashSet<>();
        Set<Long> driverIds = new HashSet<>();
        for (PlanTruckRequest item : request.trucks()) {
            if (!truckIds.add(item.truckId())) {
                throw new BadRequestException("A truck is added twice");
            }
            if (!driverIds.add(item.driverId())) {
                throw new BadRequestException("A driver can only drive one truck");
            }
            Truck truck = truckRepository.findById(item.truckId())
                    .orElseThrow(() -> new ResourceNotFoundException("Truck not found"));
            if (!truck.isActive()) {
                throw new BadRequestException("Truck " + truck.getRegistrationNumber() + " is not in use");
            }
            if (!truck.getCouncil().getId().equals(councilId)) {
                throw new BadRequestException("Truck " + truck.getRegistrationNumber() + " belongs to another council");
            }
            User driver = userRepository.findById(item.driverId())
                    .orElseThrow(() -> new ResourceNotFoundException("Driver not found"));
            if (driver.getRole() != Role.DRIVER || !driver.isEnabled()) {
                throw new BadRequestException("Choose an active driver for " + truck.getRegistrationNumber());
            }
            PlanTruck planTruck = new PlanTruck();
            planTruck.setTruck(truck);
            planTruck.setDriver(driver);
            plan.addTruck(planTruck);
        }

        // Stops: the ward's collection points + approved special pickups for that day (SRS FR-RO-04)
        List<RouteStop> stops = new ArrayList<>();
        for (CollectionPoint point : pointRepository.findByWardIdAndActiveTrueOrderByIdAsc(ward.getId())) {
            RouteStop stop = new RouteStop();
            stop.setStopType(StopType.POINT);
            stop.setCollectionPoint(point);
            stop.setName(point.getName());
            stop.setLocation(point.getLocation());
            stop.setLoadKg(point.getEstimatedKg());
            stops.add(stop);
        }
        Long wasteTypeId = wasteType == null ? null : wasteType.getId();
        for (PickupRequest pickup : pickupRepository.findByWardIdAndScheduledDateAndStatusInOrderByIdAsc(
                ward.getId(), request.planDate(), PLANNABLE_PICKUPS)) {
            if (wasteTypeId != null && !pickup.getWasteType().getId().equals(wasteTypeId)) {
                continue;
            }
            RouteStop stop = new RouteStop();
            stop.setStopType(StopType.PICKUP);
            stop.setPickupRequest(pickup);
            stop.setName("Special pickup: " + pickup.getWasteType().getName() + " - " + pickup.getAddressText());
            stop.setLocation(pickup.getLocation());
            stop.setLoadKg(properties.pickupLoadKg());
            stops.add(stop);
        }
        if (stops.isEmpty()) {
            throw new BadRequestException("This ward has no collection points and no approved pickups for that day. "
                    + "Add collection points first.");
        }

        // Run OR-Tools
        GeoPoint start = GeoPoint.of(depot.getLocation());
        GeoPoint end = GeoPoint.of(endSite(plan).getLocation());
        List<GeoPoint> places = stops.stream().map(s -> GeoPoint.of(s.getLocation())).toList();
        OptimizationProblem problem = new OptimizationProblem(
                start,
                end,
                places,
                stops.stream().map(RouteStop::getLoadKg).toList(),
                plan.getTrucks().stream().map(t -> t.getTruck().getCapacityKg()).toList(),
                shiftMinutes);
        OptimizationResult result = optimizer.solve(problem);

        for (int t = 0; t < result.routes().size(); t++) {
            PlanTruck planTruck = plan.getTrucks().get(t);
            int sequence = 1;
            for (int stopIndex : result.routes().get(t)) {
                RouteStop stop = stops.get(stopIndex);
                stop.setPlanTruck(planTruck);
                stop.setSequence(sequence++);
            }
        }
        stops.forEach(plan::addStop);

        // The "current route" to compare with: the same stops in list order
        RouteMetrics baseline = RouteMetrics.ZERO;
        for (List<Integer> route : optimizer.listOrder(problem).routes()) {
            baseline = baseline.plus(travel.measure(start, route.stream().map(places::get).toList(), end));
        }
        plan.setBaselineDistanceM(baseline.distanceM());
        plan.setBaselineMinutes(baseline.minutes());

        recalculate(plan);
        return toResponse(planRepository.save(plan));
    }

    @Override
    public RoutePlanResponse updateLayout(Long planId, PlanLayoutRequest request) {
        RoutePlan plan = find(planId);
        requireDraft(plan);

        Map<Long, PlanTruck> trucksById = new HashMap<>();
        plan.getTrucks().forEach(t -> trucksById.put(t.getId(), t));
        Map<Long, RouteStop> stopsById = new HashMap<>();
        plan.getStops().forEach(s -> stopsById.put(s.getId(), s));

        // Start with every stop unassigned, then place the ones in the lists
        for (RouteStop stop : plan.getStops()) {
            stop.setPlanTruck(null);
            stop.setSequence(0);
        }
        Set<Long> seen = new HashSet<>();
        for (PlanLayoutRequest.TruckStops item : request.trucks()) {
            PlanTruck planTruck = trucksById.get(item.planTruckId());
            if (planTruck == null) {
                throw new BadRequestException("That truck is not in this plan");
            }
            int sequence = 1;
            for (Long stopId : item.stopIds()) {
                RouteStop stop = stopsById.get(stopId);
                if (stop == null) {
                    throw new BadRequestException("That stop is not in this plan");
                }
                if (!seen.add(stopId)) {
                    throw new BadRequestException("A stop can only be on one truck");
                }
                stop.setPlanTruck(planTruck);
                stop.setSequence(sequence++);
            }
        }
        recalculate(plan);
        return toResponse(plan);
    }

    @Override
    public RoutePlanResponse publish(Long planId) {
        RoutePlan plan = find(planId);
        requireDraft(plan);
        if (plan.getPlanDate().isBefore(today())) {
            throw new BadRequestException("This plan is for a day that has passed");
        }
        if (planRepository.existsByWardIdAndPlanDateAndStatus(plan.getWard().getId(), plan.getPlanDate(),
                PlanStatus.PUBLISHED)) {
            throw new BadRequestException("A plan for this ward and day is already published. Delete it first.");
        }

        List<CollectionRoute> routesThatDay = routeRepository.findByRouteDateOrderByIdAsc(plan.getPlanDate());
        int published = 0;
        for (PlanTruck planTruck : plan.getTrucks()) {
            List<RouteStop> stops = stopsOf(plan, planTruck);
            if (stops.isEmpty()) {
                continue; // this truck is not needed
            }
            User driver = planTruck.getDriver();
            Truck truck = planTruck.getTruck();

            // Use the route the officer already planned by hand for this truck, ward and day, or make one
            CollectionRoute route = routesThatDay.stream()
                    .filter(r -> r.getTruck().getId().equals(truck.getId())
                            && r.getWard().getId().equals(plan.getWard().getId()))
                    .findFirst()
                    .orElse(null);
            if (route == null) {
                route = new CollectionRoute();
                route.setRouteDate(plan.getPlanDate());
                route.setTruck(truck);
                route.setWard(plan.getWard());
            } else if (route.getStatus() != RouteStatus.PLANNED) {
                throw new BadRequestException("Truck " + truck.getRegistrationNumber()
                        + " has already started its route in this ward on that day");
            }
            route.setDriver(driver);
            planTruck.setCollectionRoute(routeRepository.save(route));

            // Special pickups on this route go to this driver
            for (RouteStop stop : stops) {
                PickupRequest pickup = stop.getPickupRequest();
                if (pickup == null) {
                    continue;
                }
                boolean otherDriver = pickup.getAssignedDriver() == null
                        || !pickup.getAssignedDriver().getId().equals(driver.getId());
                if (PLANNABLE_PICKUPS.contains(pickup.getStatus()) && otherDriver) {
                    pickupService.assignDriver(pickup.getId(), new AssignDriverRequest(driver.getId()));
                }
            }

            notificationService.notify(driver.getId(), NotificationType.NEW_TASK,
                    "Route for " + plan.getPlanDate(),
                    stops.size() + " stops in " + plan.getWard().getName() + ", about "
                            + km(planTruck.getDistanceM()) + " km. Open My route to see them in order.",
                    "/my-route");
            published++;
        }
        if (published == 0) {
            throw new BadRequestException("No truck has any stops. Move some stops to a truck first.");
        }
        plan.setStatus(PlanStatus.PUBLISHED);
        plan.setPublishedAt(Instant.now());
        return toResponse(plan);
    }

    @Override
    public void delete(Long planId) {
        RoutePlan plan = find(planId);
        if (plan.getStatus() == PlanStatus.PUBLISHED) {
            // The drivers' routes made from this plan are removed too, if nobody has started them
            for (PlanTruck planTruck : plan.getTrucks()) {
                CollectionRoute route = planTruck.getCollectionRoute();
                if (route != null && route.getStatus() != RouteStatus.PLANNED) {
                    throw new BadRequestException("A driver has already started a route from this plan");
                }
            }
            for (PlanTruck planTruck : plan.getTrucks()) {
                CollectionRoute route = planTruck.getCollectionRoute();
                if (route != null) {
                    planTruck.setCollectionRoute(null);
                    routeRepository.delete(route);
                }
            }
        }
        planRepository.delete(plan);
    }

    // ---------- Driver ----------

    @Override
    @Transactional(readOnly = true)
    public List<StopResponse> getRouteStops(Long userId, boolean staff, Long routeId) {
        CollectionRoute route = findRoute(userId, staff, routeId);
        return planTruckRepository.findFirstByCollectionRouteIdOrderByIdDesc(route.getId())
                .map(planTruck -> stopRepository.findByPlanTruckIdOrderBySequenceAsc(planTruck.getId()).stream()
                        .map(StopResponse::from)
                        .toList())
                .orElse(List.of());
    }

    @Override
    public StopResponse completeStop(Long driverId, Long routeId, Long stopId) {
        CollectionRoute route = findRoute(driverId, false, routeId);
        if (route.getStatus() != RouteStatus.IN_PROGRESS) {
            throw new BadRequestException("Start the route first");
        }
        PlanTruck planTruck = planTruckRepository.findFirstByCollectionRouteIdOrderByIdDesc(route.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Stop not found"));
        RouteStop stop = stopRepository.findById(stopId)
                .filter(s -> s.getPlanTruck() != null && s.getPlanTruck().getId().equals(planTruck.getId()))
                .orElseThrow(() -> new ResourceNotFoundException("Stop not found"));
        if (stop.getCompletedAt() != null) {
            return StopResponse.from(stop);
        }
        // A special pickup is also marked as collected (the household gets a notification)
        PickupRequest pickup = stop.getPickupRequest();
        if (pickup != null && pickup.getStatus() == PickupStatus.ASSIGNED) {
            pickupService.complete(driverId, false, pickup.getId());
        }
        stop.setCompletedAt(Instant.now());
        return StopResponse.from(stop);
    }

    // ---------- Helpers ----------

    // Works out each truck's distance, time and load, and the plan totals
    private void recalculate(RoutePlan plan) {
        GeoPoint start = GeoPoint.of(plan.getDepot().getLocation());
        GeoPoint end = GeoPoint.of(endSite(plan).getLocation());
        RouteMetrics total = RouteMetrics.ZERO;
        for (PlanTruck planTruck : plan.getTrucks()) {
            List<RouteStop> stops = stopsOf(plan, planTruck);
            RouteMetrics metrics = travel.measure(start,
                    stops.stream().map(s -> GeoPoint.of(s.getLocation())).toList(), end);
            planTruck.setDistanceM(metrics.distanceM());
            planTruck.setMinutes(metrics.minutes());
            planTruck.setLoadKg(stops.stream().mapToInt(RouteStop::getLoadKg).sum());
            total = total.plus(metrics);
        }
        plan.setTotalDistanceM(total.distanceM());
        plan.setTotalMinutes(total.minutes());
    }

    // The stops of one truck, in driving order
    private List<RouteStop> stopsOf(RoutePlan plan, PlanTruck planTruck) {
        return plan.getStops().stream()
                .filter(s -> s.getPlanTruck() == planTruck)
                .sorted(Comparator.comparingInt(RouteStop::getSequence))
                .toList();
    }

    private RouteSite endSite(RoutePlan plan) {
        return plan.getDisposalSite() == null ? plan.getDepot() : plan.getDisposalSite();
    }

    private RoutePlanResponse toResponse(RoutePlan plan) {
        List<PlanTruckResponse> trucks = plan.getTrucks().stream()
                .map(planTruck -> {
                    Truck truck = planTruck.getTruck();
                    return new PlanTruckResponse(
                            planTruck.getId(),
                            truck.getId(),
                            truck.getRegistrationNumber(),
                            truck.getCapacityKg(),
                            planTruck.getDriver().getId(),
                            planTruck.getDriver().getFullName(),
                            km(planTruck.getDistanceM()),
                            planTruck.getMinutes(),
                            planTruck.getLoadKg(),
                            planTruck.getLoadKg() > truck.getCapacityKg(),
                            planTruck.getMinutes() > plan.getShiftMinutes(),
                            planTruck.getCollectionRoute() == null ? null : planTruck.getCollectionRoute().getId(),
                            stopsOf(plan, planTruck).stream().map(StopResponse::from).toList());
                })
                .toList();
        List<StopResponse> unassigned = plan.getStops().stream()
                .filter(s -> s.getPlanTruck() == null)
                .map(StopResponse::from)
                .toList();
        WasteType wasteType = plan.getWasteType();
        return new RoutePlanResponse(
                plan.getId(),
                plan.getPlanDate(),
                plan.getStatus(),
                plan.getWard().getId(),
                plan.getWard().getName(),
                plan.getWard().getCouncil().getId(),
                plan.getWard().getCouncil().getName(),
                wasteType == null ? null : wasteType.getId(),
                wasteType == null ? null : wasteType.getName(),
                SiteResponse.from(plan.getDepot()),
                SiteResponse.from(plan.getDisposalSite()),
                plan.getShiftMinutes(),
                km(plan.getTotalDistanceM()),
                plan.getTotalMinutes(),
                km(plan.getBaselineDistanceM()),
                plan.getBaselineMinutes(),
                plan.getStops().size(),
                plan.getCreatedBy().getFullName(),
                plan.getCreatedAt(),
                plan.getPublishedAt(),
                trucks,
                unassigned);
    }

    // 12345 m -> 12.3 km
    private static double km(int metres) {
        return Math.round(metres / 100.0) / 10.0;
    }

    private RoutePlan find(Long planId) {
        return planRepository.findWithDetailsById(planId)
                .orElseThrow(() -> new ResourceNotFoundException("Route plan not found"));
    }

    private void requireDraft(RoutePlan plan) {
        if (plan.getStatus() != PlanStatus.DRAFT) {
            throw new BadRequestException("This plan is already published");
        }
    }

    private RouteSite findSite(Long id, SiteType type, Long councilId) {
        RouteSite site = siteRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Depot or disposal site not found"));
        if (site.getSiteType() != type) {
            throw new BadRequestException(site.getName() + " is not a " +
                    (type == SiteType.DEPOT ? "depot" : "disposal site"));
        }
        if (!Objects.equals(site.getCouncil().getId(), councilId)) {
            throw new BadRequestException(site.getName() + " belongs to another council");
        }
        return site;
    }

    // A driver can only see their own routes. Staff can see every route.
    private CollectionRoute findRoute(Long userId, boolean staff, Long routeId) {
        CollectionRoute route = routeRepository.findWithDetailsById(routeId)
                .orElseThrow(() -> new ResourceNotFoundException("Route not found"));
        if (!staff && !route.getDriver().getId().equals(userId)) {
            throw new ResourceNotFoundException("Route not found");
        }
        return route;
    }

    private LocalDate today() {
        return LocalDate.now(SRI_LANKA);
    }
}