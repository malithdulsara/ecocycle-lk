-- EcoCycle LK - Step 17 demo data for the analytics dashboard (optional, for local testing only)
-- Adds a "Demo Municipal Council" with 3 wards and about 60 days of collections, complaints and drop-offs.
-- Run it once:  docker compose exec -T db psql -U ecocycle -d ecocycle < docs/analytics-demo-data.sql
-- Remove it:    see the DELETE block at the bottom of this file.
-- The demo users cannot log in (their password hash is not a real one).

BEGIN;

-- Council and wards (small squares near Colombo)
INSERT INTO councils (name, district) VALUES ('Demo Municipal Council', 'Colombo');

INSERT INTO wards (council_id, name, ward_code, boundary)
SELECT c.id, w.name, w.code, ST_GeomFromText(w.poly, 4326)
FROM councils c,
     (VALUES ('Demo North', 'DM-N', 'POLYGON((79.850 6.930, 79.870 6.930, 79.870 6.950, 79.850 6.950, 79.850 6.930))'),
             ('Demo Central', 'DM-C', 'POLYGON((79.850 6.910, 79.870 6.910, 79.870 6.930, 79.850 6.930, 79.850 6.910))'),
             ('Demo South', 'DM-S', 'POLYGON((79.850 6.890, 79.870 6.890, 79.870 6.910, 79.850 6.910, 79.850 6.890))'))
         AS w(name, code, poly)
WHERE c.name = 'Demo Municipal Council';

-- Staff and households
INSERT INTO users (full_name, email, password_hash, role)
VALUES ('Demo Driver 1', 'demo.driver1@example.com', 'demo-no-login', 'DRIVER'),
       ('Demo Driver 2', 'demo.driver2@example.com', 'demo-no-login', 'DRIVER'),
       ('Demo Operator', 'demo.operator@example.com', 'demo-no-login', 'CENTRE_OPERATOR');

INSERT INTO users (full_name, email, password_hash, role)
SELECT 'Demo Household ' || g, 'demo.household' || g || '@example.com', 'demo-no-login', 'HOUSEHOLD'
FROM generate_series(1, 30) g;

-- Each household lives in one of the 3 wards
INSERT INTO addresses (user_id, ward_id, label, address_line, city, location, is_default)
SELECT u.id, w.id, 'Home', 'No. ' || u.id || ', Demo Road', 'Colombo',
       ST_SetSRID(ST_MakePoint(79.855 + random() * 0.01, ST_Y(ST_Centroid(w.boundary)) + (random() - 0.5) * 0.01), 4326),
       TRUE
FROM users u
JOIN wards w ON w.ward_code = (ARRAY['DM-N', 'DM-C', 'DM-S'])[1 + (u.id % 3)]
WHERE u.email LIKE 'demo.household%';

-- Weekly schedules: organic Mon/Thu, plastic Wed, paper Sat in every demo ward
INSERT INTO collection_schedules (ward_id, waste_type_id, day_of_week, start_time, end_time)
SELECT w.id, t.id, s.day, '07:00', '11:00'
FROM wards w
JOIN (VALUES ('ORGANIC', 'MONDAY'), ('ORGANIC', 'THURSDAY'), ('PLASTIC', 'WEDNESDAY'), ('PAPER', 'SATURDAY'))
         AS s(code, day) ON TRUE
JOIN waste_types t ON t.code = s.code
WHERE w.ward_code LIKE 'DM-%';

-- Trucks
INSERT INTO trucks (registration_number, model, capacity_kg, council_id)
SELECT r, 'Isuzu compactor', 6000, c.id
FROM councils c, (VALUES ('DEMO-1001'), ('DEMO-1002')) AS t(r)
WHERE c.name = 'Demo Municipal Council';

-- A finished route on about 85% of the collection days of the last 60 days
INSERT INTO collection_routes (route_date, truck_id, driver_id, ward_id, status, started_at, finished_at)
SELECT d.day,
       (SELECT id FROM trucks WHERE registration_number = CASE WHEN w.ward_code = 'DM-S' THEN 'DEMO-1002' ELSE 'DEMO-1001' END),
       (SELECT id FROM users WHERE email = CASE WHEN w.ward_code = 'DM-S' THEN 'demo.driver2@example.com' ELSE 'demo.driver1@example.com' END),
       w.id, 'COMPLETED',
       d.day + TIME '07:00' - INTERVAL '5 hours 30 minutes',
       d.day + TIME '11:00' - INTERVAL '5 hours 30 minutes'
FROM wards w
JOIN LATERAL (
    SELECT DISTINCT CAST(g AS DATE) AS day
    FROM generate_series(CURRENT_DATE - 60, CURRENT_DATE - 1, INTERVAL '1 day') g
    JOIN collection_schedules s ON s.ward_id = w.id AND s.day_of_week = to_char(g, 'FMDAY')
) d ON TRUE
WHERE w.ward_code LIKE 'DM-%' AND random() < 0.85
ON CONFLICT DO NOTHING;

-- A short GPS trail for every finished route (about 6 km)
INSERT INTO truck_locations (truck_id, route_id, location, speed_kmh, recorded_at)
SELECT r.truck_id, r.id,
       ST_SetSRID(ST_MakePoint(79.852 + (p % 2) * 0.015, ST_Y(ST_Centroid(w.boundary)) - 0.008 + p * 0.004), 4326),
       20, r.started_at + p * INTERVAL '10 minutes'
FROM collection_routes r
JOIN wards w ON w.id = r.ward_id
CROSS JOIN generate_series(0, 4) p
WHERE w.ward_code LIKE 'DM-%';

-- Depot + one published route plan per finished route, with stops the driver marked as done
INSERT INTO route_sites (council_id, name, site_type, location)
SELECT id, 'Demo Depot', 'DEPOT', ST_SetSRID(ST_MakePoint(79.845, 6.92), 4326)
FROM councils WHERE name = 'Demo Municipal Council';

INSERT INTO route_plans (plan_date, ward_id, waste_type_id, depot_id, shift_minutes, status,
                         total_distance_m, total_minutes, baseline_distance_m, baseline_minutes,
                         created_by, published_at)
SELECT r.route_date, r.ward_id,
       (SELECT s.waste_type_id FROM collection_schedules s
        WHERE s.ward_id = r.ward_id AND s.day_of_week = to_char(r.route_date, 'FMDAY') LIMIT 1),
       (SELECT id FROM route_sites WHERE name = 'Demo Depot' LIMIT 1),
       480, 'PUBLISHED', 6200, 95, 8100, 120,
       (SELECT id FROM users WHERE role = 'ADMIN' ORDER BY id LIMIT 1), now()
FROM collection_routes r
JOIN wards w ON w.id = r.ward_id
WHERE w.ward_code LIKE 'DM-%';

INSERT INTO route_plan_trucks (plan_id, truck_id, driver_id, distance_m, minutes, load_kg, collection_route_id)
SELECT p.id, r.truck_id, r.driver_id, 6200, 95, 0, r.id
FROM route_plans p
JOIN collection_routes r ON r.ward_id = p.ward_id AND r.route_date = p.plan_date
JOIN wards w ON w.id = p.ward_id
WHERE w.ward_code LIKE 'DM-%';

INSERT INTO route_stops (plan_id, plan_truck_id, sequence, stop_type, name, location, load_kg, completed_at)
SELECT pt.plan_id, pt.id, s, 'POINT', 'Demo stop ' || s,
       ST_SetSRID(ST_MakePoint(79.86, 6.92), 4326),
       60 + floor(random() * 120)::int,
       r.started_at + s * INTERVAL '15 minutes'
FROM route_plan_trucks pt
JOIN collection_routes r ON r.id = pt.collection_route_id
JOIN wards w ON w.id = r.ward_id
CROSS JOIN generate_series(1, 8) s
WHERE w.ward_code LIKE 'DM-%';

-- Complaints: about 70 over 60 days, most resolved, some late, some still open
INSERT INTO complaints (tracking_code, category, priority, status, description, location, ward_id,
                        sla_due_at, resolved_at, created_at, updated_at)
SELECT 'DMO-' || lpad(g::text, 6, '0'),
       c.category, 'MEDIUM', c.status, 'Demo complaint ' || g,
       ST_SetSRID(ST_MakePoint(79.86, 6.92), 4326),
       (SELECT id FROM wards WHERE ward_code = (ARRAY['DM-N', 'DM-C', 'DM-S'])[1 + (g % 3)]),
       c.created + INTERVAL '48 hours',
       CASE WHEN c.status = 'RESOLVED' THEN c.created + (12 + floor(random() * 60)::int) * INTERVAL '1 hour' END,
       c.created, c.created
FROM generate_series(1, 70) g
CROSS JOIN LATERAL (
    SELECT (ARRAY['MISSED_PICKUP', 'OVERFLOWING_BIN', 'ILLEGAL_DUMPING', 'DAMAGED_BIN', 'OTHER'])[1 + floor(random() * 5)::int] AS category,
           CASE WHEN g % 7 = 0 THEN 'OPEN' WHEN g % 11 = 0 THEN 'REJECTED' ELSE 'RESOLVED' END AS status,
           now() - (floor(random() * 60)::int) * INTERVAL '1 day' - g * INTERVAL '1 minute' AS created
) c;

-- Collection centre and credited drop-offs
INSERT INTO collection_centres (name, address, location)
VALUES ('Demo Recycling Centre', 'Demo Road, Colombo', ST_SetSRID(ST_MakePoint(79.86, 6.92), 4326)),
       ('Demo Green Hub', 'Lake Road, Colombo', ST_SetSRID(ST_MakePoint(79.865, 6.90), 4326));

INSERT INTO drop_offs (receipt_number, household_id, centre_id, operator_id, total_weight_kg, total_points,
                       status, created_at)
SELECT 'DMO-' || lpad(g::text, 8, '0'),
       (SELECT id FROM users WHERE email = 'demo.household' || (1 + g % 30) || '@example.com'),
       (SELECT id FROM collection_centres WHERE name = CASE WHEN g % 3 = 0 THEN 'Demo Green Hub' ELSE 'Demo Recycling Centre' END),
       (SELECT id FROM users WHERE email = 'demo.operator@example.com'),
       0, 0,
       CASE WHEN g % 25 = 0 THEN 'PENDING_REVIEW' ELSE 'CREDITED' END,
       now() - (floor(random() * 60)::int) * INTERVAL '1 day'
FROM generate_series(1, 120) g;

INSERT INTO drop_off_items (drop_off_id, waste_type_id, weight_kg, points_per_kg, multiplier, points)
SELECT d.id, m.waste_type_id, m.kg, r.points_per_kg, 1, floor(m.kg * r.points_per_kg)
FROM drop_offs d
CROSS JOIN LATERAL (
    SELECT t.id AS waste_type_id, round(CAST(0.5 + random() * 4 AS NUMERIC), 2) AS kg
    FROM waste_types t
    WHERE t.code IN ('PLASTIC', 'PAPER', 'GLASS', 'METAL')
    ORDER BY random() + d.id * 0  -- a different mix for each drop-off
    LIMIT 2
) m
JOIN material_rates r ON r.waste_type_id = m.waste_type_id
WHERE d.receipt_number LIKE 'DMO-%';

UPDATE drop_offs d
SET total_weight_kg = s.kg, total_points = s.points
FROM (SELECT drop_off_id, SUM(weight_kg) AS kg, SUM(points) AS points FROM drop_off_items GROUP BY drop_off_id) s
WHERE s.drop_off_id = d.id AND d.receipt_number LIKE 'DMO-%';

COMMIT;

-- ---------- To remove the demo data later, run this block ----------
-- BEGIN;
-- DELETE FROM drop_off_items WHERE drop_off_id IN (SELECT id FROM drop_offs WHERE receipt_number LIKE 'DMO-%');
-- DELETE FROM drop_offs WHERE receipt_number LIKE 'DMO-%';
-- DELETE FROM collection_centres WHERE name IN ('Demo Recycling Centre', 'Demo Green Hub');
-- DELETE FROM complaints WHERE tracking_code LIKE 'DMO-%';
-- DELETE FROM route_plans WHERE ward_id IN (SELECT id FROM wards WHERE ward_code LIKE 'DM-%');
-- DELETE FROM collection_routes WHERE ward_id IN (SELECT id FROM wards WHERE ward_code LIKE 'DM-%');
-- DELETE FROM route_sites WHERE name = 'Demo Depot';
-- DELETE FROM trucks WHERE registration_number LIKE 'DEMO-%';
-- DELETE FROM users WHERE email LIKE 'demo.%@example.com';
-- DELETE FROM councils WHERE name = 'Demo Municipal Council';
-- COMMIT;