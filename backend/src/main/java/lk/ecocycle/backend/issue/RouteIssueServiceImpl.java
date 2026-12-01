package lk.ecocycle.backend.issue;

import lk.ecocycle.backend.common.exception.BadRequestException;
import lk.ecocycle.backend.common.exception.ResourceNotFoundException;
import lk.ecocycle.backend.common.geo.GeoUtils;
import lk.ecocycle.backend.issue.dto.CreateRouteIssueRequest;
import lk.ecocycle.backend.issue.dto.ResolveRouteIssueRequest;
import lk.ecocycle.backend.issue.dto.RouteIssueResponse;
import lk.ecocycle.backend.notification.NotificationService;
import lk.ecocycle.backend.notification.NotificationType;
import lk.ecocycle.backend.pickup.PickupRequest;
import lk.ecocycle.backend.pickup.PickupRequestRepository;
import lk.ecocycle.backend.storage.FileStorageService;
import lk.ecocycle.backend.truck.CollectionRoute;
import lk.ecocycle.backend.truck.CollectionRouteRepository;
import lk.ecocycle.backend.truck.RouteStatus;
import lk.ecocycle.backend.user.Role;
import lk.ecocycle.backend.user.User;
import lk.ecocycle.backend.user.UserRepository;
import lk.ecocycle.backend.ward.WardRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@Service
@Transactional
public class RouteIssueServiceImpl implements RouteIssueService {

    // Web page where council officers see the reports
    private static final String STAFF_PAGE = "/route-issues";
    // Driver's page (the mobile app opens its Issues tab)
    private static final String DRIVER_PAGE = "/my-issues";

    private static final Map<RouteIssueType, String> TYPE_NAMES = Map.of(
            RouteIssueType.TRUCK_BREAKDOWN, "Truck breakdown",
            RouteIssueType.ROAD_BLOCKED, "Road blocked",
            RouteIssueType.NO_ACCESS, "Cannot reach the place",
            RouteIssueType.BIN_OVERFLOWING, "Too much waste",
            RouteIssueType.WRONG_WASTE, "Wrong or mixed waste",
            RouteIssueType.ILLEGAL_DUMPING, "Illegal dumping",
            RouteIssueType.OTHER, "Other problem"
    );

    private final RouteIssueRepository issueRepository;
    private final CollectionRouteRepository routeRepository;
    private final PickupRequestRepository pickupRepository;
    private final UserRepository userRepository;
    private final WardRepository wardRepository;
    private final FileStorageService fileStorageService;
    private final NotificationService notificationService;

    public RouteIssueServiceImpl(RouteIssueRepository issueRepository,
                                 CollectionRouteRepository routeRepository,
                                 PickupRequestRepository pickupRepository,
                                 UserRepository userRepository,
                                 WardRepository wardRepository,
                                 FileStorageService fileStorageService,
                                 NotificationService notificationService) {
        this.issueRepository = issueRepository;
        this.routeRepository = routeRepository;
        this.pickupRepository = pickupRepository;
        this.userRepository = userRepository;
        this.wardRepository = wardRepository;
        this.fileStorageService = fileStorageService;
        this.notificationService = notificationService;
    }

    // ---------- Driver ----------

    @Override
    public RouteIssueResponse report(Long driverId, CreateRouteIssueRequest request) {
        User driver = userRepository.findById(driverId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        RouteIssue issue = new RouteIssue();
        issue.setDriver(driver);
        issue.setType(request.type());
        issue.setDescription(request.description().trim());
        issue.setRoute(findRoute(driverId, request.routeId()));
        issue.setPickup(findPickup(driverId, request.pickupId()));

        if (request.latitude() != null && request.longitude() != null) {
            issue.setLocation(GeoUtils.toPoint(request.latitude(), request.longitude()));
        }

        String photo = blankToNull(request.photoFileName());
        if (photo != null && !fileStorageService.exists(photo)) {
            throw new BadRequestException("Photo not found. Please upload it again.");
        }
        issue.setPhotoFileName(photo);

        // The ward: from the route, else the pickup, else where the driver is standing
        if (issue.getRoute() != null) {
            issue.setWard(issue.getRoute().getWard());
        } else if (issue.getPickup() != null) {
            issue.setWard(issue.getPickup().getWard());
        } else if (issue.getLocation() != null) {
            issue.setWard(wardRepository.findWardContaining(request.latitude(), request.longitude()).orElse(null));
        }

        issueRepository.save(issue);
        tellOfficers(issue);
        return RouteIssueResponse.from(issue);
    }

    @Override
    @Transactional(readOnly = true)
    public List<RouteIssueResponse> getMine(Long driverId) {
        return issueRepository.findTop30ByDriverIdOrderByCreatedAtDesc(driverId).stream()
                .map(RouteIssueResponse::from)
                .toList();
    }

    // ---------- Council officer / admin ----------

    @Override
    @Transactional(readOnly = true)
    public List<RouteIssueResponse> getAll(RouteIssueStatus status) {
        List<RouteIssue> issues = status == null
                ? issueRepository.findTop200ByOrderByCreatedAtDesc()
                : issueRepository.findByStatusOrderByCreatedAtDesc(status);
        return issues.stream().map(RouteIssueResponse::from).toList();
    }

    @Override
    public RouteIssueResponse resolve(Long officerId, Long issueId, ResolveRouteIssueRequest request) {
        RouteIssue issue = issueRepository.findWithDetailsById(issueId)
                .orElseThrow(() -> new ResourceNotFoundException("Issue not found"));
        if (issue.getStatus() != RouteIssueStatus.OPEN) {
            throw new BadRequestException("This issue is already resolved");
        }
        User officer = userRepository.findById(officerId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        issue.setStatus(RouteIssueStatus.RESOLVED);
        issue.setResolutionNote(request.note().trim());
        issue.setResolvedBy(officer);
        issue.setResolvedAt(Instant.now());

        notificationService.notify(issue.getDriver().getId(), NotificationType.NEW_TASK,
                "Issue resolved: " + typeName(issue.getType()),
                officer.getFullName() + ": " + issue.getResolutionNote(), DRIVER_PAGE);
        return RouteIssueResponse.from(issue);
    }

    // ---------- Helpers ----------

    // The route the issue is about. Not given = the route the driver is driving now (or none).
    private CollectionRoute findRoute(Long driverId, Long routeId) {
        if (routeId == null) {
            return routeRepository.findFirstByDriverIdAndStatus(driverId, RouteStatus.IN_PROGRESS).orElse(null);
        }
        CollectionRoute route = routeRepository.findWithDetailsById(routeId)
                .orElseThrow(() -> new ResourceNotFoundException("Route not found"));
        if (!route.getDriver().getId().equals(driverId)) {
            throw new ResourceNotFoundException("Route not found");
        }
        return route;
    }

    // A driver can only report about pickups assigned to them
    private PickupRequest findPickup(Long driverId, Long pickupId) {
        if (pickupId == null) {
            return null;
        }
        PickupRequest pickup = pickupRepository.findWithDetailsById(pickupId)
                .orElseThrow(() -> new ResourceNotFoundException("Pickup not found"));
        User assigned = pickup.getAssignedDriver();
        if (assigned == null || !assigned.getId().equals(driverId)) {
            throw new ResourceNotFoundException("Pickup not found");
        }
        return pickup;
    }

    // "Kamal (WP AB-2541, Kollupitiya): The road is flooded near the temple."
    private void tellOfficers(RouteIssue issue) {
        List<Long> officers = userRepository.findByRoleAndEnabledTrueOrderByFullNameAsc(Role.COUNCIL_OFFICER)
                .stream().map(User::getId).toList();
        if (officers.isEmpty()) {
            return;
        }
        StringBuilder where = new StringBuilder();
        if (issue.getRoute() != null) {
            where.append(issue.getRoute().getTruck().getRegistrationNumber());
        }
        if (issue.getWard() != null) {
            where.append(where.isEmpty() ? "" : ", ").append(issue.getWard().getName());
        }
        String who = issue.getDriver().getFullName() + (where.isEmpty() ? "" : " (" + where + ")");
        notificationService.notifyAll(officers, NotificationType.NEW_TASK,
                "Driver reported: " + typeName(issue.getType()), who + ": " + issue.getDescription(), STAFF_PAGE);
    }

    private String typeName(RouteIssueType type) {
        return TYPE_NAMES.get(type);
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}