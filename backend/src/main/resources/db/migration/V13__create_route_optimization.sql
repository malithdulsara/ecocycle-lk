-- Step 16: route optimization

-- Depots (where trucks start the day) and disposal sites (where they unload) of a council
CREATE TABLE route_sites (
    id         BIGSERIAL PRIMARY KEY,
    council_id BIGINT       NOT NULL REFERENCES councils (id) ON DELETE CASCADE,
    name       VARCHAR(150) NOT NULL,
    -- DEPOT, DISPOSAL
    site_type  VARCHAR(20)  NOT NULL,
    location   geometry(Point, 4326) NOT NULL,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_route_sites_council ON route_sites (council_id);

-- Places in a ward where the truck stops to collect (a street, a lane, a bin point)
CREATE TABLE collection_points (
    id           BIGSERIAL PRIMARY KEY,
    ward_id      BIGINT       NOT NULL REFERENCES wards (id) ON DELETE CASCADE,
    name         VARCHAR(150) NOT NULL,
    location     geometry(Point, 4326) NOT NULL,
    -- About how much waste is collected here on one visit
    estimated_kg INTEGER      NOT NULL DEFAULT 50,
    active       BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_collection_points_ward ON collection_points (ward_id);

-- One optimization of one ward on one day. DRAFT = the officer can still change it, PUBLISHED = sent to drivers
CREATE TABLE route_plans (
    id                  BIGSERIAL PRIMARY KEY,
    plan_date           DATE        NOT NULL,
    ward_id             BIGINT      NOT NULL REFERENCES wards (id) ON DELETE CASCADE,
    -- NULL = all waste types
    waste_type_id       BIGINT REFERENCES waste_types (id),
    depot_id            BIGINT      NOT NULL REFERENCES route_sites (id),
    -- NULL = trucks go back to the depot at the end
    disposal_site_id    BIGINT REFERENCES route_sites (id),
    shift_minutes       INTEGER     NOT NULL,
    status              VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
    total_distance_m    INTEGER     NOT NULL DEFAULT 0,
    total_minutes       INTEGER     NOT NULL DEFAULT 0,
    -- The same stops in the order they are listed (no optimization), to show the saving
    baseline_distance_m INTEGER     NOT NULL DEFAULT 0,
    baseline_minutes    INTEGER     NOT NULL DEFAULT 0,
    created_by          BIGINT      NOT NULL REFERENCES users (id),
    published_at        TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_route_plans_date ON route_plans (plan_date);

-- One truck (and its driver) inside a plan
CREATE TABLE route_plan_trucks (
    id                  BIGSERIAL PRIMARY KEY,
    plan_id             BIGINT  NOT NULL REFERENCES route_plans (id) ON DELETE CASCADE,
    truck_id            BIGINT  NOT NULL REFERENCES trucks (id),
    driver_id           BIGINT  NOT NULL REFERENCES users (id),
    distance_m          INTEGER NOT NULL DEFAULT 0,
    minutes             INTEGER NOT NULL DEFAULT 0,
    load_kg             INTEGER NOT NULL DEFAULT 0,
    -- The driver's route, made when the plan is published
    collection_route_id BIGINT REFERENCES collection_routes (id) ON DELETE SET NULL,
    CONSTRAINT uq_plan_truck UNIQUE (plan_id, truck_id)
);

CREATE INDEX idx_plan_trucks_route ON route_plan_trucks (collection_route_id);

-- The stops of a plan, in driving order. plan_truck_id NULL = no truck could fit it in
CREATE TABLE route_stops (
    id                  BIGSERIAL PRIMARY KEY,
    plan_id             BIGINT       NOT NULL REFERENCES route_plans (id) ON DELETE CASCADE,
    plan_truck_id       BIGINT REFERENCES route_plan_trucks (id) ON DELETE SET NULL,
    sequence            INTEGER      NOT NULL DEFAULT 0,
    -- POINT (a collection point) or PICKUP (an approved special pickup)
    stop_type           VARCHAR(20)  NOT NULL,
    collection_point_id BIGINT REFERENCES collection_points (id) ON DELETE SET NULL,
    pickup_request_id   BIGINT REFERENCES pickup_requests (id) ON DELETE SET NULL,
    -- Copied, so the stop still makes sense if the point is changed later
    name                VARCHAR(400) NOT NULL,
    location            geometry(Point, 4326) NOT NULL,
    load_kg             INTEGER      NOT NULL DEFAULT 0,
    -- Set when the driver marks the stop as done
    completed_at        TIMESTAMPTZ
);

CREATE INDEX idx_route_stops_plan ON route_stops (plan_id);
CREATE INDEX idx_route_stops_truck ON route_stops (plan_truck_id, sequence);