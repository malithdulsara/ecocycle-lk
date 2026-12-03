package lk.ecocycle.backend.routing.dto;

import lk.ecocycle.backend.routing.CollectionPoint;

public record PointResponse(
        Long id,
        Long wardId,
        String name,
        double latitude,
        double longitude,
        int estimatedKg,
        boolean active
) {
    public static PointResponse from(CollectionPoint point) {
        return new PointResponse(
                point.getId(),
                point.getWard().getId(),
                point.getName(),
                point.getLocation().getY(),
                point.getLocation().getX(),
                point.getEstimatedKg(),
                point.isActive()
        );
    }
}