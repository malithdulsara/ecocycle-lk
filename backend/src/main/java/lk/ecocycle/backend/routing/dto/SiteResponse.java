package lk.ecocycle.backend.routing.dto;

import lk.ecocycle.backend.routing.RouteSite;
import lk.ecocycle.backend.routing.SiteType;

public record SiteResponse(
        Long id,
        Long councilId,
        String councilName,
        String name,
        SiteType siteType,
        double latitude,
        double longitude
) {
    public static SiteResponse from(RouteSite site) {
        if (site == null) {
            return null;
        }
        return new SiteResponse(
                site.getId(),
                site.getCouncil().getId(),
                site.getCouncil().getName(),
                site.getName(),
                site.getSiteType(),
                site.getLocation().getY(),
                site.getLocation().getX()
        );
    }
}