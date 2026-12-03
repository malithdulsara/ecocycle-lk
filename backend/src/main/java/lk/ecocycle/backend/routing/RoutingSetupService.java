package lk.ecocycle.backend.routing;

import lk.ecocycle.backend.routing.dto.PointRequest;
import lk.ecocycle.backend.routing.dto.PointResponse;
import lk.ecocycle.backend.routing.dto.SiteRequest;
import lk.ecocycle.backend.routing.dto.SiteResponse;

import java.util.List;

// What the optimizer needs before it can run: depots, disposal sites and collection points
public interface RoutingSetupService {

    List<SiteResponse> getSites(Long councilId);

    SiteResponse createSite(SiteRequest request);

    SiteResponse updateSite(Long id, SiteRequest request);

    void deleteSite(Long id);

    List<PointResponse> getPoints(Long wardId);

    PointResponse createPoint(Long wardId, PointRequest request);

    PointResponse updatePoint(Long id, PointRequest request);

    void deletePoint(Long id);
}