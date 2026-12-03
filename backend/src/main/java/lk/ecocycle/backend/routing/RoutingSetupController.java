package lk.ecocycle.backend.routing;

import jakarta.validation.Valid;
import lk.ecocycle.backend.common.ApiResponse;
import lk.ecocycle.backend.routing.dto.PointRequest;
import lk.ecocycle.backend.routing.dto.PointResponse;
import lk.ecocycle.backend.routing.dto.SiteRequest;
import lk.ecocycle.backend.routing.dto.SiteResponse;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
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

import java.util.List;

// Council officer / admin: depots, disposal sites and the collection points of each ward
@RestController
@RequestMapping("/api/v1")
@PreAuthorize("hasAnyRole('ADMIN', 'COUNCIL_OFFICER')")
public class RoutingSetupController {

    private final RoutingSetupService setupService;

    public RoutingSetupController(RoutingSetupService setupService) {
        this.setupService = setupService;
    }

    // ---------- Depots and disposal sites ----------

    // ?councilId=1
    @GetMapping("/route-sites")
    public ApiResponse<List<SiteResponse>> getSites(@RequestParam Long councilId) {
        return ApiResponse.ok(setupService.getSites(councilId));
    }

    @PostMapping("/route-sites")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<SiteResponse> createSite(@Valid @RequestBody SiteRequest request) {
        return ApiResponse.ok("Place saved", setupService.createSite(request));
    }

    @PutMapping("/route-sites/{id}")
    public ApiResponse<SiteResponse> updateSite(@PathVariable Long id, @Valid @RequestBody SiteRequest request) {
        return ApiResponse.ok("Place saved", setupService.updateSite(id, request));
    }

    @DeleteMapping("/route-sites/{id}")
    public ApiResponse<Void> deleteSite(@PathVariable Long id) {
        setupService.deleteSite(id);
        return ApiResponse.ok("Place deleted", null);
    }

    // ---------- Collection points ----------

    // ?wardId=3
    @GetMapping("/collection-points")
    public ApiResponse<List<PointResponse>> getPoints(@RequestParam Long wardId) {
        return ApiResponse.ok(setupService.getPoints(wardId));
    }

    // ?wardId=3
    @PostMapping("/collection-points")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<PointResponse> createPoint(@RequestParam Long wardId, @Valid @RequestBody PointRequest request) {
        return ApiResponse.ok("Collection point added", setupService.createPoint(wardId, request));
    }

    @PutMapping("/collection-points/{id}")
    public ApiResponse<PointResponse> updatePoint(@PathVariable Long id, @Valid @RequestBody PointRequest request) {
        return ApiResponse.ok("Collection point saved", setupService.updatePoint(id, request));
    }

    @DeleteMapping("/collection-points/{id}")
    public ApiResponse<Void> deletePoint(@PathVariable Long id) {
        setupService.deletePoint(id);
        return ApiResponse.ok("Collection point deleted", null);
    }
}