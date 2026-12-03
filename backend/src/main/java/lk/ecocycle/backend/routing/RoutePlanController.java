package lk.ecocycle.backend.routing;

import jakarta.validation.Valid;
import lk.ecocycle.backend.common.ApiResponse;
import lk.ecocycle.backend.routing.dto.PlanLayoutRequest;
import lk.ecocycle.backend.routing.dto.RoutePlanRequest;
import lk.ecocycle.backend.routing.dto.RoutePlanResponse;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

// Council officer / admin: optimized collection routes (SRS FR-RO-02 to FR-RO-06)
@RestController
@RequestMapping("/api/v1/route-plans")
@PreAuthorize("hasAnyRole('ADMIN', 'COUNCIL_OFFICER')")
public class RoutePlanController {

    private final RoutePlanService planService;

    public RoutePlanController(RoutePlanService planService) {
        this.planService = planService;
    }

    // ?date=2026-12-03
    @GetMapping
    public ApiResponse<List<RoutePlanResponse>> getByDate(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return ApiResponse.ok(planService.getByDate(date));
    }

    @GetMapping("/{id}")
    public ApiResponse<RoutePlanResponse> getById(@PathVariable Long id) {
        return ApiResponse.ok(planService.getById(id));
    }

    // Runs the optimizer (can take up to about 20 seconds)
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<RoutePlanResponse> create(Authentication auth, @Valid @RequestBody RoutePlanRequest request) {
        return ApiResponse.ok("Routes optimized", planService.create(Long.valueOf(auth.getName()), request));
    }

    @PutMapping("/{id}/stops")
    public ApiResponse<RoutePlanResponse> updateLayout(@PathVariable Long id,
                                                       @Valid @RequestBody PlanLayoutRequest request) {
        return ApiResponse.ok("Changes saved", planService.updateLayout(id, request));
    }

    @PostMapping("/{id}/publish")
    public ApiResponse<RoutePlanResponse> publish(@PathVariable Long id) {
        return ApiResponse.ok("Routes sent to the drivers", planService.publish(id));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@PathVariable Long id) {
        planService.delete(id);
        return ApiResponse.ok("Plan deleted", null);
    }
}