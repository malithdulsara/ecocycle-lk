package lk.ecocycle.backend.routing;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lk.ecocycle.backend.council.Council;
import org.locationtech.jts.geom.Point;

import java.time.Instant;

// A depot or a disposal site of a council
@Entity
@Table(name = "route_sites")
public class RouteSite {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "council_id", nullable = false)
    private Council council;

    @Column(nullable = false, length = 150)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(name = "site_type", nullable = false, length = 20)
    private SiteType siteType;

    @Column(nullable = false, columnDefinition = "geometry(Point, 4326)")
    private Point location;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        createdAt = Instant.now();
    }

    public Long getId() { return id; }

    public Council getCouncil() { return council; }
    public void setCouncil(Council council) { this.council = council; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public SiteType getSiteType() { return siteType; }
    public void setSiteType(SiteType siteType) { this.siteType = siteType; }

    public Point getLocation() { return location; }
    public void setLocation(Point location) { this.location = location; }
}