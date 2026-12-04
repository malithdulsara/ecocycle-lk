package lk.ecocycle.backend.analytics;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.Date;
import java.sql.Types;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

// Read-only SQL for the analytics dashboard. Plain SQL (not JPA) because these are big GROUP BY queries.
// Days are counted in Sri Lanka time. A null filter id means "all".
@Repository
public class AnalyticsRepository {

    private static final String TZ = "'Asia/Colombo'";

    // Wards the filter covers (council and/or ward)
    private static final String SCOPE_WARDS = """
            sw AS (
                SELECT w.id, w.council_id
                FROM wards w
                WHERE (CAST(:councilId AS BIGINT) IS NULL OR w.council_id = :councilId)
                  AND (CAST(:wardId AS BIGINT) IS NULL OR w.id = :wardId)
            )
            """;

    // Each household's home ward: the default address, or else the oldest one (same rule as "My schedule")
    private static final String HOME_WARD = """
            LEFT JOIN LATERAL (
                SELECT a.ward_id
                FROM addresses a
                WHERE a.user_id = %s
                ORDER BY a.is_default DESC, a.created_at ASC
                LIMIT 1
            ) hw ON TRUE
            """;

    // With a council or ward filter, only households living there. Without one, every household.
    private static final String HOME_WARD_IN_SCOPE = """
            ((CAST(:councilId AS BIGINT) IS NULL AND CAST(:wardId AS BIGINT) IS NULL)
             OR hw.ward_id IN (SELECT id FROM sw))
            """;

    private final NamedParameterJdbcTemplate jdbc;

    public AnalyticsRepository(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    // ---------- Rows returned by the queries ----------

    public record WardInfo(Long wardId, String wardName, Long councilId, String councilName) {
    }

    public record WasteTypeInfo(Long id, String name, String color) {
    }

    // One ward on one collection day. completed = a route in that ward was finished that day.
    public record CollectionDay(Long wardId, LocalDate day, boolean completed) {
    }

    // Waste collected (kg) on one day, in one ward, of one waste type (null = mixed), by one truck (null = unknown)
    public record CollectedRow(Long wardId, LocalDate day, Long wasteTypeId, Long truckId, double kg) {
    }

    // Recyclables weighed at a centre. wardId = the household's home ward (null = no address in a ward)
    public record RecycledRow(Long wardId, LocalDate day, Long wasteTypeId, Long centreId, Long householdId,
                              Long dropOffId, double kg, long points) {
    }

    public record ComplaintRow(Long wardId, String category, String status, Instant createdAt,
                               Instant resolvedAt, Instant slaDueAt) {
    }

    public record CentreInfo(Long id, String name) {
    }

    // A finished route. gpsMetres = length of the GPS trail, plannedMetres = from the route plan (null = no plan)
    public record TripRow(Long routeId, Long truckId, String registrationNumber, LocalDate day,
                          double gpsMetres, Integer plannedMetres) {
    }

    public record PlanTotals(int plans, long optimizedMetres, long baselineMetres) {
    }

    // ---------- Lookups ----------

    public List<WardInfo> findWards(AnalyticsFilter filter) {
        String sql = "WITH " + SCOPE_WARDS + """
                SELECT w.id, w.name, c.id AS council_id, c.name AS council_name
                FROM wards w
                JOIN sw ON sw.id = w.id
                JOIN councils c ON c.id = w.council_id
                ORDER BY c.name, w.name
                """;
        return jdbc.query(sql, params(filter), (rs, i) ->
                new WardInfo(rs.getLong("id"), rs.getString("name"), rs.getLong("council_id"),
                        rs.getString("council_name")));
    }

    // Names shown in the report heading (null = not found)
    public String findCouncilName(Long id) {
        return findName("SELECT name FROM councils WHERE id = :id", id);
    }

    public String findWasteTypeName(Long id) {
        return findName("SELECT name FROM waste_types WHERE id = :id", id);
    }

    public String findTruckRegistration(Long id) {
        return findName("SELECT registration_number FROM trucks WHERE id = :id", id);
    }

    private String findName(String sql, Long id) {
        List<String> names = jdbc.queryForList(sql, new MapSqlParameterSource("id", id), String.class);
        return names.isEmpty() ? null : names.get(0);
    }

    public List<WasteTypeInfo> findWasteTypes() {
        return jdbc.query("SELECT id, name, color FROM waste_types ORDER BY sort_order, id", (rs, i) ->
                new WasteTypeInfo(rs.getLong("id"), rs.getString("name"), rs.getString("color")));
    }

    public List<CentreInfo> findCentres() {
        return jdbc.query("SELECT id, name FROM collection_centres ORDER BY name", (rs, i) ->
                new CentreInfo(rs.getLong("id"), rs.getString("name")));
    }

    // ---------- Collections (scheduled vs completed) ----------

    // Every ward + day on which a collection was due between "from" and "dueTo".
    // Council-wide holiday changes are applied: a CANCELLED day is skipped, a RESCHEDULED day moves to new_date.
    public List<CollectionDay> findCollectionDays(AnalyticsFilter filter, LocalDate dueTo) {
        String sql = "WITH " + SCOPE_WARDS + """
                , days AS (
                    SELECT CAST(d AS DATE) AS day
                    FROM generate_series(CAST(:from AS DATE), CAST(:dueTo AS DATE), INTERVAL '1 day') d
                ),
                due AS (
                    SELECT s.ward_id, days.day
                    FROM days
                    JOIN collection_schedules s ON s.day_of_week = to_char(days.day, 'FMDAY')
                    JOIN sw ON sw.id = s.ward_id
                    WHERE (CAST(:wasteTypeId AS BIGINT) IS NULL OR s.waste_type_id = :wasteTypeId)
                      AND NOT EXISTS (SELECT 1 FROM schedule_changes sc
                                      WHERE sc.council_id = sw.council_id AND sc.change_date = days.day)
                    UNION
                    SELECT s.ward_id, sc.new_date
                    FROM schedule_changes sc
                    JOIN sw ON sw.council_id = sc.council_id
                    JOIN collection_schedules s ON s.ward_id = sw.id
                                               AND s.day_of_week = to_char(sc.change_date, 'FMDAY')
                    WHERE sc.change_type = 'RESCHEDULED'
                      AND sc.new_date BETWEEN CAST(:from AS DATE) AND CAST(:dueTo AS DATE)
                      AND (CAST(:wasteTypeId AS BIGINT) IS NULL OR s.waste_type_id = :wasteTypeId)
                ),
                done AS (
                    SELECT DISTINCT r.ward_id, r.route_date AS day
                    FROM collection_routes r
                    JOIN sw ON sw.id = r.ward_id
                    WHERE r.status = 'COMPLETED'
                      AND r.route_date BETWEEN CAST(:from AS DATE) AND CAST(:dueTo AS DATE)
                )
                SELECT due.ward_id, due.day, (done.ward_id IS NOT NULL) AS completed
                FROM due
                LEFT JOIN done ON done.ward_id = due.ward_id AND done.day = due.day
                ORDER BY due.day
                """;
        MapSqlParameterSource params = params(filter).addValue("dueTo", Date.valueOf(dueTo), Types.DATE);
        return jdbc.query(sql, params, (rs, i) -> new CollectionDay(
                rs.getLong("ward_id"), rs.getDate("day").toLocalDate(), rs.getBoolean("completed")));
    }

    // With a waste type filter, only routes made from a route plan for that waste type
    public int countCompletedRoutes(AnalyticsFilter filter) {
        String sql = "WITH " + SCOPE_WARDS + """
                SELECT COUNT(*)
                FROM collection_routes r
                JOIN sw ON sw.id = r.ward_id
                WHERE r.status = 'COMPLETED'
                  AND r.route_date BETWEEN CAST(:from AS DATE) AND CAST(:to AS DATE)
                  AND (CAST(:truckId AS BIGINT) IS NULL OR r.truck_id = :truckId)
                  AND (CAST(:wasteTypeId AS BIGINT) IS NULL OR EXISTS (
                          SELECT 1 FROM route_plan_trucks pt JOIN route_plans p ON p.id = pt.plan_id
                          WHERE pt.collection_route_id = r.id AND p.waste_type_id = :wasteTypeId))
                """;
        Integer count = jdbc.queryForObject(sql, params(filter), Integer.class);
        return count == null ? 0 : count;
    }

    public int countCompletedPickups(AnalyticsFilter filter) {
        String sql = "WITH " + SCOPE_WARDS + """
                SELECT COUNT(*)
                FROM pickup_requests p
                JOIN sw ON sw.id = p.ward_id
                WHERE p.status = 'COMPLETED'
                  AND CAST(p.completed_at AT TIME ZONE %s AS DATE) BETWEEN CAST(:from AS DATE) AND CAST(:to AS DATE)
                  AND (CAST(:wasteTypeId AS BIGINT) IS NULL OR p.waste_type_id = :wasteTypeId)
                """.formatted(TZ);
        Integer count = jdbc.queryForObject(sql, params(filter), Integer.class);
        return count == null ? 0 : count;
    }

    // ---------- Tonnage ----------

    // Waste collected = the expected load of every stop the drivers marked as done,
    // plus special pickups finished outside an optimized route (each counted as pickupLoadKg)
    public List<CollectedRow> findCollected(AnalyticsFilter filter, int pickupLoadKg) {
        String sql = "WITH " + SCOPE_WARDS + """
                SELECT p.ward_id, CAST(st.completed_at AT TIME ZONE %1$s AS DATE) AS day,
                       p.waste_type_id, pt.truck_id, SUM(st.load_kg) AS kg
                FROM route_stops st
                JOIN route_plans p ON p.id = st.plan_id
                JOIN sw ON sw.id = p.ward_id
                LEFT JOIN route_plan_trucks pt ON pt.id = st.plan_truck_id
                WHERE st.completed_at IS NOT NULL
                  AND CAST(st.completed_at AT TIME ZONE %1$s AS DATE) BETWEEN CAST(:from AS DATE) AND CAST(:to AS DATE)
                  AND (CAST(:wasteTypeId AS BIGINT) IS NULL OR p.waste_type_id = :wasteTypeId)
                  AND (CAST(:truckId AS BIGINT) IS NULL OR pt.truck_id = :truckId)
                GROUP BY 1, 2, 3, 4
                UNION ALL
                SELECT pr.ward_id, CAST(pr.completed_at AT TIME ZONE %1$s AS DATE) AS day,
                       pr.waste_type_id, NULL, COUNT(*) * :pickupLoadKg AS kg
                FROM pickup_requests pr
                JOIN sw ON sw.id = pr.ward_id
                WHERE pr.status = 'COMPLETED'
                  AND CAST(:truckId AS BIGINT) IS NULL
                  AND CAST(pr.completed_at AT TIME ZONE %1$s AS DATE) BETWEEN CAST(:from AS DATE) AND CAST(:to AS DATE)
                  AND (CAST(:wasteTypeId AS BIGINT) IS NULL OR pr.waste_type_id = :wasteTypeId)
                  AND NOT EXISTS (SELECT 1 FROM route_stops st
                                  WHERE st.pickup_request_id = pr.id AND st.completed_at IS NOT NULL)
                GROUP BY 1, 2, 3
                """.formatted(TZ);
        MapSqlParameterSource params = params(filter).addValue("pickupLoadKg", pickupLoadKg);
        return jdbc.query(sql, params, (rs, i) -> new CollectedRow(
                rs.getLong("ward_id"),
                rs.getDate("day").toLocalDate(),
                rs.getObject("waste_type_id", Long.class),
                rs.getObject("truck_id", Long.class),
                rs.getDouble("kg")));
    }

    // ---------- Recycling ----------

    // Credited drop-offs: one row per drop-off and material
    public List<RecycledRow> findRecycled(AnalyticsFilter filter) {
        String sql = "WITH " + SCOPE_WARDS + """
                SELECT hw.ward_id, CAST(d.created_at AT TIME ZONE %1$s AS DATE) AS day,
                       i.waste_type_id, d.centre_id, d.household_id, d.id AS drop_off_id,
                       SUM(i.weight_kg) AS kg, SUM(i.points) AS points
                FROM drop_offs d
                JOIN drop_off_items i ON i.drop_off_id = d.id
                %2$s
                WHERE d.status = 'CREDITED'
                  AND CAST(d.created_at AT TIME ZONE %1$s AS DATE) BETWEEN CAST(:from AS DATE) AND CAST(:to AS DATE)
                  AND (CAST(:wasteTypeId AS BIGINT) IS NULL OR i.waste_type_id = :wasteTypeId)
                  AND %3$s
                GROUP BY 1, 2, 3, 4, 5, 6
                """.formatted(TZ, HOME_WARD.formatted("d.household_id"), HOME_WARD_IN_SCOPE);
        return jdbc.query(sql, params(filter), (rs, i) -> new RecycledRow(
                rs.getObject("ward_id", Long.class),
                rs.getDate("day").toLocalDate(),
                rs.getLong("waste_type_id"),
                rs.getLong("centre_id"),
                rs.getLong("household_id"),
                rs.getLong("drop_off_id"),
                rs.getDouble("kg"),
                rs.getLong("points")));
    }

    // Drop-offs held for an admin to check (unusually large)
    public int countPendingDropOffs(AnalyticsFilter filter) {
        String sql = "WITH " + SCOPE_WARDS + """
                SELECT COUNT(*)
                FROM drop_offs d
                %2$s
                WHERE d.status = 'PENDING_REVIEW'
                  AND CAST(d.created_at AT TIME ZONE %1$s AS DATE) BETWEEN CAST(:from AS DATE) AND CAST(:to AS DATE)
                  AND %3$s
                """.formatted(TZ, HOME_WARD.formatted("d.household_id"), HOME_WARD_IN_SCOPE);
        Integer count = jdbc.queryForObject(sql, params(filter), Integer.class);
        return count == null ? 0 : count;
    }

    public long sumRedeemedPoints(AnalyticsFilter filter) {
        String sql = "WITH " + SCOPE_WARDS + """
                SELECT COALESCE(SUM(r.points), 0)
                FROM reward_redemptions r
                %2$s
                WHERE CAST(r.created_at AT TIME ZONE %1$s AS DATE) BETWEEN CAST(:from AS DATE) AND CAST(:to AS DATE)
                  AND %3$s
                """.formatted(TZ, HOME_WARD.formatted("r.user_id"), HOME_WARD_IN_SCOPE);
        Long sum = jdbc.queryForObject(sql, params(filter), Long.class);
        return sum == null ? 0 : sum;
    }

    // ---------- Complaints ----------

    // Complaints made in the period
    public List<ComplaintRow> findComplaints(AnalyticsFilter filter) {
        String sql = "WITH " + SCOPE_WARDS + """
                SELECT c.ward_id, c.category, c.status, c.created_at, c.resolved_at, c.sla_due_at
                FROM complaints c
                JOIN sw ON sw.id = c.ward_id
                WHERE CAST(c.created_at AT TIME ZONE %s AS DATE) BETWEEN CAST(:from AS DATE) AND CAST(:to AS DATE)
                ORDER BY c.created_at
                """.formatted(TZ);
        return jdbc.query(sql, params(filter), (rs, i) -> new ComplaintRow(
                rs.getLong("ward_id"),
                rs.getString("category"),
                rs.getString("status"),
                rs.getTimestamp("created_at").toInstant(),
                rs.getTimestamp("resolved_at") == null ? null : rs.getTimestamp("resolved_at").toInstant(),
                rs.getTimestamp("sla_due_at").toInstant()));
    }

    // ---------- Fleet ----------

    // Finished routes with the length of their GPS trail and their planned distance
    public List<TripRow> findTrips(AnalyticsFilter filter) {
        String sql = "WITH " + SCOPE_WARDS + """
                SELECT r.id, r.truck_id, t.registration_number, r.route_date,
                       COALESCE((SELECT ST_Length(CAST(ST_MakeLine(tl.location ORDER BY tl.recorded_at) AS geography))
                                 FROM truck_locations tl
                                 WHERE tl.route_id = r.id), 0) AS gps_m,
                       (SELECT MAX(pt.distance_m) FROM route_plan_trucks pt
                        WHERE pt.collection_route_id = r.id) AS planned_m
                FROM collection_routes r
                JOIN sw ON sw.id = r.ward_id
                JOIN trucks t ON t.id = r.truck_id
                WHERE r.status = 'COMPLETED'
                  AND r.route_date BETWEEN CAST(:from AS DATE) AND CAST(:to AS DATE)
                  AND (CAST(:truckId AS BIGINT) IS NULL OR r.truck_id = :truckId)
                  AND (CAST(:wasteTypeId AS BIGINT) IS NULL OR EXISTS (
                          SELECT 1 FROM route_plan_trucks pt JOIN route_plans p ON p.id = pt.plan_id
                          WHERE pt.collection_route_id = r.id AND p.waste_type_id = :wasteTypeId))
                ORDER BY r.route_date
                """;
        return jdbc.query(sql, params(filter), (rs, i) -> new TripRow(
                rs.getLong("id"),
                rs.getLong("truck_id"),
                rs.getString("registration_number"),
                rs.getDate("route_date").toLocalDate(),
                rs.getDouble("gps_m"),
                rs.getObject("planned_m", Integer.class)));
    }

    // Published route plans: optimized distance vs the same stops in list order
    public PlanTotals findPlanTotals(AnalyticsFilter filter) {
        String sql = "WITH " + SCOPE_WARDS + """
                SELECT COUNT(*) AS plans,
                       COALESCE(SUM(p.total_distance_m), 0) AS optimized_m,
                       COALESCE(SUM(p.baseline_distance_m), 0) AS baseline_m
                FROM route_plans p
                JOIN sw ON sw.id = p.ward_id
                WHERE p.status = 'PUBLISHED'
                  AND p.plan_date BETWEEN CAST(:from AS DATE) AND CAST(:to AS DATE)
                  AND (CAST(:wasteTypeId AS BIGINT) IS NULL OR p.waste_type_id = :wasteTypeId)
                  AND (CAST(:truckId AS BIGINT) IS NULL
                       OR EXISTS (SELECT 1 FROM route_plan_trucks pt WHERE pt.plan_id = p.id AND pt.truck_id = :truckId))
                """;
        return jdbc.queryForObject(sql, params(filter), (rs, i) -> new PlanTotals(
                rs.getInt("plans"), rs.getLong("optimized_m"), rs.getLong("baseline_m")));
    }

    // ---------- Helpers ----------

    private static MapSqlParameterSource params(AnalyticsFilter filter) {
        return new MapSqlParameterSource()
                .addValue("from", Date.valueOf(filter.from()), Types.DATE)
                .addValue("to", Date.valueOf(filter.to()), Types.DATE)
                .addValue("councilId", filter.councilId(), Types.BIGINT)
                .addValue("wardId", filter.wardId(), Types.BIGINT)
                .addValue("wasteTypeId", filter.wasteTypeId(), Types.BIGINT)
                .addValue("truckId", filter.truckId(), Types.BIGINT);
    }
}