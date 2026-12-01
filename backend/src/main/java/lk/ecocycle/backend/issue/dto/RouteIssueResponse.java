package lk.ecocycle.backend.issue.dto;

import lk.ecocycle.backend.issue.RouteIssue;
import lk.ecocycle.backend.issue.RouteIssueStatus;
import lk.ecocycle.backend.issue.RouteIssueType;
import lk.ecocycle.backend.pickup.PickupRequest;
import lk.ecocycle.backend.truck.CollectionRoute;
import lk.ecocycle.backend.user.User;
import lk.ecocycle.backend.ward.Ward;
import org.locationtech.jts.geom.Point;

import java.time.Instant;

public record RouteIssueResponse(
        Long id,
        RouteIssueType type,
        RouteIssueStatus status,
        String description,
        Double latitude,
        Double longitude,
        String photoFileName,
        Long driverId,
        String driverName,
        String driverPhone,
        Long routeId,
        String registrationNumber,
        Long pickupId,
        String pickupAddress,
        Long wardId,
        String wardName,
        String councilName,
        String resolutionNote,
        String resolvedByName,
        Instant resolvedAt,
        Instant createdAt
) {
    public static RouteIssueResponse from(RouteIssue issue) {
        User driver = issue.getDriver();
        CollectionRoute route = issue.getRoute();
        PickupRequest pickup = issue.getPickup();
        Ward ward = issue.getWard();
        Point location = issue.getLocation();
        User resolvedBy = issue.getResolvedBy();
        return new RouteIssueResponse(
                issue.getId(),
                issue.getType(),
                issue.getStatus(),
                issue.getDescription(),
                location == null ? null : location.getY(),
                location == null ? null : location.getX(),
                issue.getPhotoFileName(),
                driver.getId(),
                driver.getFullName(),
                driver.getPhone(),
                route == null ? null : route.getId(),
                route == null ? null : route.getTruck().getRegistrationNumber(),
                pickup == null ? null : pickup.getId(),
                pickup == null ? null : pickup.getAddressText(),
                ward == null ? null : ward.getId(),
                ward == null ? null : ward.getName(),
                ward == null ? null : ward.getCouncil().getName(),
                issue.getResolutionNote(),
                resolvedBy == null ? null : resolvedBy.getFullName(),
                issue.getResolvedAt(),
                issue.getCreatedAt()
        );
    }
}