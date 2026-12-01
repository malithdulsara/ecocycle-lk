package lk.ecocycle.backend.issue;

import jakarta.validation.Valid;
import lk.ecocycle.backend.common.ApiResponse;
import lk.ecocycle.backend.issue.dto.CreateRouteIssueRequest;
import lk.ecocycle.backend.issue.dto.ResolveRouteIssueRequest;
import lk.ecocycle.backend.issue.dto.RouteIssueResponse;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/route-issues")
public class RouteIssueController {

    private static final String STAFF = "hasAnyRole('ADMIN', 'COUNCIL_OFFICER')";

    private final RouteIssueService issueService;

    public RouteIssueController(RouteIssueService issueService) {
        this.issueService = issueService;
    }

    // ---------- Driver ----------

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('DRIVER')")
    public ApiResponse<RouteIssueResponse> report(Authentication auth, @Valid @RequestBody CreateRouteIssueRequest request) {
        return ApiResponse.ok("Issue reported", issueService.report(userId(auth), request));
    }

    @GetMapping("/my")
    @PreAuthorize("hasRole('DRIVER')")
    public ApiResponse<List<RouteIssueResponse>> getMine(Authentication auth) {
        return ApiResponse.ok(issueService.getMine(userId(auth)));
    }

    // ---------- Council officer / admin ----------

    // ?status=OPEN (left out = all)
    @GetMapping
    @PreAuthorize(STAFF)
    public ApiResponse<List<RouteIssueResponse>> getAll(@RequestParam(required = false) RouteIssueStatus status) {
        return ApiResponse.ok(issueService.getAll(status));
    }

    @PostMapping("/{id}/resolve")
    @PreAuthorize(STAFF)
    public ApiResponse<RouteIssueResponse> resolve(Authentication auth, @PathVariable Long id,
                                                   @Valid @RequestBody ResolveRouteIssueRequest request) {
        return ApiResponse.ok("Issue resolved", issueService.resolve(userId(auth), id, request));
    }

    // The token's "sub" claim is the user id
    private Long userId(Authentication auth) {
        return Long.valueOf(auth.getName());
    }
}