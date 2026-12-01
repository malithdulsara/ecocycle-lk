package lk.ecocycle.backend.issue;

import lk.ecocycle.backend.issue.dto.CreateRouteIssueRequest;
import lk.ecocycle.backend.issue.dto.ResolveRouteIssueRequest;
import lk.ecocycle.backend.issue.dto.RouteIssueResponse;

import java.util.List;

public interface RouteIssueService {

    // ----- Driver -----

    // Saves the report and tells every council officer
    RouteIssueResponse report(Long driverId, CreateRouteIssueRequest request);

    // The driver's latest 30 reports
    List<RouteIssueResponse> getMine(Long driverId);

    // ----- Council officer / admin -----

    // status = null: the latest 200 of every status
    List<RouteIssueResponse> getAll(RouteIssueStatus status);

    // Marks it resolved and tells the driver
    RouteIssueResponse resolve(Long officerId, Long issueId, ResolveRouteIssueRequest request);
}