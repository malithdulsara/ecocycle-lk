-- Problems a driver reports from the road (truck breakdown, blocked road, ...)
CREATE TABLE route_issues (
    id              BIGSERIAL PRIMARY KEY,
    driver_id       BIGINT        NOT NULL REFERENCES users (id),
    -- The route the driver was on (NULL = reported outside a route)
    route_id        BIGINT REFERENCES collection_routes (id) ON DELETE SET NULL,
    -- The special pickup it is about (NULL = not about a pickup)
    pickup_id       BIGINT REFERENCES pickup_requests (id) ON DELETE SET NULL,
    ward_id         BIGINT REFERENCES wards (id),
    -- TRUCK_BREAKDOWN, ROAD_BLOCKED, NO_ACCESS, BIN_OVERFLOWING, WRONG_WASTE, ILLEGAL_DUMPING, OTHER
    type            VARCHAR(30)   NOT NULL,
    description     VARCHAR(1000) NOT NULL,
    -- Where the driver was (NULL = the phone did not know)
    location        geometry(Point, 4326),
    photo_file_name VARCHAR(100),
    -- OPEN, RESOLVED
    status          VARCHAR(20)   NOT NULL DEFAULT 'OPEN',
    resolution_note VARCHAR(500),
    resolved_by     BIGINT REFERENCES users (id),
    resolved_at     TIMESTAMPTZ,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE INDEX idx_route_issues_driver ON route_issues (driver_id, created_at);
CREATE INDEX idx_route_issues_status ON route_issues (status, created_at);