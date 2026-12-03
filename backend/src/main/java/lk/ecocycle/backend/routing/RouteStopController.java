package lk.ecocycle.backend.routing;

import lk.ecocycle.backend.common.ApiResponse;
import lk.ecocycle.backend.routing.dto.StopResponse;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

// The ordered stops of a driver's route (SRS FR-RO-07)
@RestController
@RequestMapping("/api/v1/routes/{routeId}/stops")
public class RouteStopController {

    private final RoutePlanService planService;

    public RouteStopController(RoutePlanService planService) {
        this.planService = planService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('DRIVER', 'ADMIN', 'COUNCIL_OFFICER')")
    public ApiResponse<List<StopResponse>> getStops(Authentication auth, @PathVariable Long routeId) {
        return ApiResponse.ok(planService.getRouteStops(userId(auth), isStaff(auth), routeId));
    }

    @PostMapping("/{stopId}/complete")
    @PreAuthorize("hasRole('DRIVER')")
    public ApiResponse<StopResponse> complete(Authentication auth, @PathVariable Long routeId,
                                              @PathVariable Long stopId) {
        return ApiResponse.ok("Stop done", planService.completeStop(userId(auth), routeId, stopId));
    }

    // The token's "sub" claim is the user id
    private Long userId(Authentication auth) {
        return Long.valueOf(auth.getName());
    }

    private boolean isStaff(Authentication auth) {
        return auth.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN") || a.getAuthority().equals("ROLE_COUNCIL_OFFICER"));
    }
}