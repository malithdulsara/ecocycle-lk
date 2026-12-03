package lk.ecocycle.backend.routing;

import lk.ecocycle.backend.common.exception.BadRequestException;
import lk.ecocycle.backend.common.exception.ResourceNotFoundException;
import lk.ecocycle.backend.common.geo.GeoUtils;
import lk.ecocycle.backend.council.Council;
import lk.ecocycle.backend.council.CouncilRepository;
import lk.ecocycle.backend.routing.dto.PointRequest;
import lk.ecocycle.backend.routing.dto.PointResponse;
import lk.ecocycle.backend.routing.dto.SiteRequest;
import lk.ecocycle.backend.routing.dto.SiteResponse;
import lk.ecocycle.backend.ward.Ward;
import lk.ecocycle.backend.ward.WardRepository;
import org.locationtech.jts.geom.Point;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class RoutingSetupServiceImpl implements RoutingSetupService {

    private final RouteSiteRepository siteRepository;
    private final CollectionPointRepository pointRepository;
    private final RoutePlanRepository planRepository;
    private final CouncilRepository councilRepository;
    private final WardRepository wardRepository;

    public RoutingSetupServiceImpl(RouteSiteRepository siteRepository,
                                   CollectionPointRepository pointRepository,
                                   RoutePlanRepository planRepository,
                                   CouncilRepository councilRepository,
                                   WardRepository wardRepository) {
        this.siteRepository = siteRepository;
        this.pointRepository = pointRepository;
        this.planRepository = planRepository;
        this.councilRepository = councilRepository;
        this.wardRepository = wardRepository;
    }

    // ---------- Depots and disposal sites ----------

    @Override
    @Transactional(readOnly = true)
    public List<SiteResponse> getSites(Long councilId) {
        return siteRepository.findByCouncilIdOrderBySiteTypeAscNameAsc(councilId).stream()
                .map(SiteResponse::from)
                .toList();
    }

    @Override
    public SiteResponse createSite(SiteRequest request) {
        RouteSite site = new RouteSite();
        applySite(site, request);
        return SiteResponse.from(siteRepository.save(site));
    }

    @Override
    public SiteResponse updateSite(Long id, SiteRequest request) {
        RouteSite site = findSite(id);
        applySite(site, request);
        return SiteResponse.from(site);
    }

    @Override
    public void deleteSite(Long id) {
        RouteSite site = findSite(id);
        if (planRepository.existsByDepotIdOrDisposalSiteId(id, id)) {
            throw new BadRequestException("This place is used by a route plan. Delete those plans first.");
        }
        siteRepository.delete(site);
    }

    private void applySite(RouteSite site, SiteRequest request) {
        Council council = councilRepository.findById(request.councilId())
                .orElseThrow(() -> new ResourceNotFoundException("Council not found"));
        site.setCouncil(council);
        site.setName(request.name().trim());
        site.setSiteType(request.siteType());
        site.setLocation(GeoUtils.toPoint(request.latitude(), request.longitude()));
    }

    private RouteSite findSite(Long id) {
        return siteRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Depot or disposal site not found"));
    }

    // ---------- Collection points ----------

    @Override
    @Transactional(readOnly = true)
    public List<PointResponse> getPoints(Long wardId) {
        return pointRepository.findByWardIdOrderByIdAsc(wardId).stream()
                .map(PointResponse::from)
                .toList();
    }

    @Override
    public PointResponse createPoint(Long wardId, PointRequest request) {
        Ward ward = wardRepository.findById(wardId)
                .orElseThrow(() -> new ResourceNotFoundException("Ward not found"));
        CollectionPoint point = new CollectionPoint();
        point.setWard(ward);
        applyPoint(point, request);
        return PointResponse.from(pointRepository.save(point));
    }

    @Override
    public PointResponse updatePoint(Long id, PointRequest request) {
        CollectionPoint point = findPoint(id);
        applyPoint(point, request);
        return PointResponse.from(point);
    }

    @Override
    public void deletePoint(Long id) {
        // Old plans keep their stops: the stop has its own copy of the name and place
        pointRepository.delete(findPoint(id));
    }

    private void applyPoint(CollectionPoint point, PointRequest request) {
        Point location = GeoUtils.toPoint(request.latitude(), request.longitude());
        // If the ward has a boundary, the point must be inside it
        if (point.getWard().getBoundary() != null && !point.getWard().getBoundary().covers(location)) {
            throw new BadRequestException("The point is outside the ward " + point.getWard().getName());
        }
        point.setName(request.name().trim());
        point.setLocation(location);
        point.setEstimatedKg(request.estimatedKg());
        point.setActive(request.active() == null || request.active());
    }

    private CollectionPoint findPoint(Long id) {
        return pointRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Collection point not found"));
    }
}