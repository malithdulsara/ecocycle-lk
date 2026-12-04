package lk.ecocycle.backend.analytics;

import lk.ecocycle.backend.analytics.AnalyticsRepository.CentreInfo;
import lk.ecocycle.backend.analytics.AnalyticsRepository.CollectedRow;
import lk.ecocycle.backend.analytics.AnalyticsRepository.CollectionDay;
import lk.ecocycle.backend.analytics.AnalyticsRepository.ComplaintRow;
import lk.ecocycle.backend.analytics.AnalyticsRepository.PlanTotals;
import lk.ecocycle.backend.analytics.AnalyticsRepository.RecycledRow;
import lk.ecocycle.backend.analytics.AnalyticsRepository.TripRow;
import lk.ecocycle.backend.analytics.AnalyticsRepository.WardInfo;
import lk.ecocycle.backend.analytics.AnalyticsRepository.WasteTypeInfo;
import lk.ecocycle.backend.analytics.dto.ComplaintStats;
import lk.ecocycle.backend.analytics.dto.FleetStats;
import lk.ecocycle.backend.analytics.dto.OverviewResponse;
import lk.ecocycle.backend.analytics.dto.RecyclingStats;
import lk.ecocycle.backend.analytics.report.Report;
import lk.ecocycle.backend.analytics.report.Report.ReportTable;
import lk.ecocycle.backend.common.exception.BadRequestException;
import lk.ecocycle.backend.complaint.ComplaintCategory;
import lk.ecocycle.backend.complaint.ComplaintStatus;
import lk.ecocycle.backend.routing.RoutingProperties;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import java.util.function.ToDoubleFunction;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class AnalyticsServiceImpl implements AnalyticsService {

    private static final ZoneId SRI_LANKA = ZoneId.of("Asia/Colombo");
    private static final String MIXED_COLOR = "#94a3b8";
    private static final int TOP_CENTRES = 5;

    private final AnalyticsRepository repository;
    private final AnalyticsProperties properties;
    private final RoutingProperties routingProperties;

    public AnalyticsServiceImpl(AnalyticsRepository repository, AnalyticsProperties properties,
                                RoutingProperties routingProperties) {
        this.repository = repository;
        this.properties = properties;
        this.routingProperties = routingProperties;
    }

    // ---------- Filter ----------

    @Override
    public AnalyticsFilter resolveFilter(LocalDate from, LocalDate to, Long councilId, Long wardId,
                                         Long wasteTypeId, Long truckId) {
        LocalDate end = to != null ? to : today();
        LocalDate start = from != null ? from : end.minusDays(29);
        if (start.isAfter(end)) {
            throw new BadRequestException("The start date must be before the end date");
        }
        long days = ChronoUnit.DAYS.between(start, end) + 1;
        if (days > properties.maxRangeDays()) {
            throw new BadRequestException("Choose a period of " + properties.maxRangeDays() + " days or less");
        }
        return new AnalyticsFilter(start, end, councilId, wardId, wasteTypeId, truckId);
    }

    // ---------- Overview: collections, tonnage, recycling (FR-AN-01, FR-AN-02) ----------

    @Override
    public OverviewResponse getOverview(AnalyticsFilter filter) {
        List<WardInfo> wards = repository.findWards(filter);
        List<CollectionDay> collectionDays = findCollectionDays(filter);
        List<CollectedRow> collected = repository.findCollected(filter, routingProperties.pickupLoadKg());
        List<RecycledRow> recycled = repository.findRecycled(filter);
        List<ComplaintRow> complaints = repository.findComplaints(filter);

        // ----- KPIs -----
        int scheduled = collectionDays.size();
        int completed = (int) collectionDays.stream().filter(CollectionDay::completed).count();
        Set<Long> wardsScheduled = collectionDays.stream().map(CollectionDay::wardId).collect(Collectors.toSet());
        Set<Long> wardsServed = collectionDays.stream().filter(CollectionDay::completed)
                .map(CollectionDay::wardId).collect(Collectors.toSet());
        double tonnageKg = collected.stream().mapToDouble(CollectedRow::kg).sum();
        double recycledKg = recycled.stream().mapToDouble(RecycledRow::kg).sum();
        int openComplaints = (int) complaints.stream().filter(c -> !isClosed(c.status())).count();

        OverviewResponse.Kpis kpis = new OverviewResponse.Kpis(
                scheduled,
                completed,
                scheduled - completed,
                percent(completed, scheduled),
                wardsServed.size(),
                wardsScheduled.size(),
                percent(wardsServed.size(), wardsScheduled.size()),
                repository.countCompletedRoutes(filter),
                repository.countCompletedPickups(filter),
                round(tonnageKg),
                round(recycledKg),
                percent(recycledKg, tonnageKg + recycledKg),
                complaints.size(),
                openComplaints);

        // ----- Day by day -----
        Map<LocalDate, int[]> collectionsByDay = new HashMap<>();
        for (CollectionDay day : collectionDays) {
            int[] counts = collectionsByDay.computeIfAbsent(day.day(), d -> new int[2]);
            counts[0]++;
            if (day.completed()) {
                counts[1]++;
            }
        }
        Map<LocalDate, Double> tonnageByDay = sumBy(collected, CollectedRow::day, CollectedRow::kg);
        Map<LocalDate, Double> recycledByDay = sumBy(recycled, RecycledRow::day, RecycledRow::kg);
        List<OverviewResponse.DailyPoint> daily = new ArrayList<>();
        for (LocalDate day = filter.from(); !day.isAfter(filter.to()); day = day.plusDays(1)) {
            int[] counts = collectionsByDay.getOrDefault(day, new int[2]);
            daily.add(new OverviewResponse.DailyPoint(day.toString(), counts[0], counts[1],
                    round(tonnageByDay.getOrDefault(day, 0.0)), round(recycledByDay.getOrDefault(day, 0.0))));
        }

        // ----- Ward by ward -----
        Map<Long, int[]> collectionsByWard = new HashMap<>();
        for (CollectionDay day : collectionDays) {
            int[] counts = collectionsByWard.computeIfAbsent(day.wardId(), w -> new int[2]);
            counts[0]++;
            if (day.completed()) {
                counts[1]++;
            }
        }
        Map<Long, Double> tonnageByWard = sumBy(collected, CollectedRow::wardId, CollectedRow::kg);
        Map<Long, Double> recycledByWard = sumBy(recycled.stream().filter(r -> r.wardId() != null).toList(),
                RecycledRow::wardId, RecycledRow::kg);
        Map<Long, Long> complaintsByWard = complaints.stream()
                .collect(Collectors.groupingBy(ComplaintRow::wardId, Collectors.counting()));

        List<OverviewResponse.WardRow> wardRows = new ArrayList<>();
        for (WardInfo ward : wards) {
            int[] counts = collectionsByWard.getOrDefault(ward.wardId(), new int[2]);
            double wardTonnage = tonnageByWard.getOrDefault(ward.wardId(), 0.0);
            double wardRecycled = recycledByWard.getOrDefault(ward.wardId(), 0.0);
            int wardComplaints = complaintsByWard.getOrDefault(ward.wardId(), 0L).intValue();
            boolean hasData = counts[0] > 0 || wardTonnage > 0 || wardRecycled > 0 || wardComplaints > 0;
            if (hasData) {
                wardRows.add(new OverviewResponse.WardRow(ward.wardId(), ward.wardName(), ward.councilId(),
                        ward.councilName(), counts[0], counts[1], percent(counts[1], counts[0]),
                        round(wardTonnage), round(wardRecycled), wardComplaints));
            }
        }

        // ----- Waste type by waste type -----
        Map<Long, Double> collectedByType = new HashMap<>();
        double mixedKg = 0;
        for (CollectedRow row : collected) {
            if (row.wasteTypeId() == null) {
                mixedKg += row.kg();
            } else {
                collectedByType.merge(row.wasteTypeId(), row.kg(), Double::sum);
            }
        }
        Map<Long, Double> recycledByType = sumBy(recycled, RecycledRow::wasteTypeId, RecycledRow::kg);
        List<OverviewResponse.WasteTypeRow> typeRows = new ArrayList<>();
        for (WasteTypeInfo type : repository.findWasteTypes()) {
            double typeCollected = collectedByType.getOrDefault(type.id(), 0.0);
            double typeRecycled = recycledByType.getOrDefault(type.id(), 0.0);
            if (typeCollected > 0 || typeRecycled > 0) {
                typeRows.add(new OverviewResponse.WasteTypeRow(type.id(), type.name(), type.color(),
                        round(typeCollected), round(typeRecycled)));
            }
        }
        if (mixedKg > 0) {
            // Route plans made for "all waste types"
            typeRows.add(new OverviewResponse.WasteTypeRow(null, "Mixed", MIXED_COLOR, round(mixedKg), 0));
        }

        return new OverviewResponse(kpis, daily, wardRows, typeRows);
    }

    // ---------- Complaints (FR-AN-03) ----------

    @Override
    public ComplaintStats getComplaints(AnalyticsFilter filter) {
        List<ComplaintRow> complaints = repository.findComplaints(filter);
        Instant now = Instant.now();

        int open = 0;
        int overdue = 0;
        int resolved = 0;
        int rejected = 0;
        int metSla = 0;
        int missedSla = 0;
        long resolutionMinutes = 0;
        for (ComplaintRow c : complaints) {
            ComplaintStatus status = ComplaintStatus.valueOf(c.status());
            if (status == ComplaintStatus.RESOLVED) {
                resolved++;
                if (c.resolvedAt() != null) {
                    resolutionMinutes += Duration.between(c.createdAt(), c.resolvedAt()).toMinutes();
                    if (c.resolvedAt().isAfter(c.slaDueAt())) {
                        missedSla++;
                    } else {
                        metSla++;
                    }
                }
            } else if (status == ComplaintStatus.REJECTED) {
                rejected++;
            } else {
                open++;
                if (now.isAfter(c.slaDueAt())) {
                    overdue++;
                    missedSla++;
                }
            }
        }
        Double averageHours = resolved == 0 ? null : round(resolutionMinutes / 60.0 / resolved);
        Double slaCompliance = metSla + missedSla == 0 ? null : percent(metSla, metSla + missedSla);

        // Every category, biggest first
        Map<String, Long> categoryCounts = complaints.stream()
                .collect(Collectors.groupingBy(ComplaintRow::category, Collectors.counting()));
        List<ComplaintStats.CountRow> byCategory = new ArrayList<>();
        for (ComplaintCategory category : ComplaintCategory.values()) {
            long count = categoryCounts.getOrDefault(category.name(), 0L);
            if (count > 0) {
                byCategory.add(new ComplaintStats.CountRow(category.name(), (int) count));
            }
        }
        byCategory.sort(Comparator.comparingInt(ComplaintStats.CountRow::count).reversed());

        Map<String, Long> statusCounts = complaints.stream()
                .collect(Collectors.groupingBy(ComplaintRow::status, Collectors.counting()));
        List<ComplaintStats.CountRow> byStatus = new ArrayList<>();
        for (ComplaintStatus status : ComplaintStatus.values()) {
            byStatus.add(new ComplaintStats.CountRow(status.name(),
                    statusCounts.getOrDefault(status.name(), 0L).intValue()));
        }

        Map<LocalDate, Long> openedByDay = complaints.stream()
                .collect(Collectors.groupingBy(c -> localDay(c.createdAt()), Collectors.counting()));
        Map<LocalDate, Long> resolvedByDay = complaints.stream()
                .filter(c -> c.resolvedAt() != null && ComplaintStatus.RESOLVED.name().equals(c.status()))
                .collect(Collectors.groupingBy(c -> localDay(c.resolvedAt()), Collectors.counting()));
        List<ComplaintStats.DailyCount> daily = new ArrayList<>();
        for (LocalDate day = filter.from(); !day.isAfter(filter.to()); day = day.plusDays(1)) {
            daily.add(new ComplaintStats.DailyCount(day.toString(),
                    openedByDay.getOrDefault(day, 0L).intValue(),
                    resolvedByDay.getOrDefault(day, 0L).intValue()));
        }

        return new ComplaintStats(complaints.size(), open, overdue, resolved, rejected,
                averageHours, slaCompliance, byCategory, byStatus, daily);
    }

    // ---------- Recycling / reward programme (FR-AN-04) ----------

    @Override
    public RecyclingStats getRecycling(AnalyticsFilter filter) {
        List<RecycledRow> rows = repository.findRecycled(filter);

        Set<Long> households = rows.stream().map(RecycledRow::householdId).collect(Collectors.toSet());
        Set<Long> dropOffs = rows.stream().map(RecycledRow::dropOffId).collect(Collectors.toSet());
        double kg = rows.stream().mapToDouble(RecycledRow::kg).sum();
        long points = rows.stream().mapToLong(RecycledRow::points).sum();

        // Materials
        Map<Long, Double> kgByType = sumBy(rows, RecycledRow::wasteTypeId, RecycledRow::kg);
        Map<Long, Long> pointsByType = rows.stream()
                .collect(Collectors.groupingBy(RecycledRow::wasteTypeId, Collectors.summingLong(RecycledRow::points)));
        List<RecyclingStats.MaterialRow> materials = new ArrayList<>();
        for (WasteTypeInfo type : repository.findWasteTypes()) {
            if (kgByType.containsKey(type.id())) {
                materials.add(new RecyclingStats.MaterialRow(type.id(), type.name(), type.color(),
                        round(kgByType.get(type.id())), pointsByType.getOrDefault(type.id(), 0L)));
            }
        }
        materials.sort(Comparator.comparingDouble(RecyclingStats.MaterialRow::kg).reversed());

        // Top centres by kg
        Map<Long, String> centreNames = repository.findCentres().stream()
                .collect(Collectors.toMap(CentreInfo::id, CentreInfo::name));
        Map<Long, List<RecycledRow>> rowsByCentre = rows.stream()
                .collect(Collectors.groupingBy(RecycledRow::centreId));
        List<RecyclingStats.CentreRow> centres = new ArrayList<>();
        rowsByCentre.forEach((centreId, centreRows) -> centres.add(new RecyclingStats.CentreRow(
                centreId,
                centreNames.getOrDefault(centreId, "Centre #" + centreId),
                (int) centreRows.stream().map(RecycledRow::dropOffId).distinct().count(),
                round(centreRows.stream().mapToDouble(RecycledRow::kg).sum()),
                centreRows.stream().mapToLong(RecycledRow::points).sum())));
        centres.sort(Comparator.comparingDouble(RecyclingStats.CentreRow::kg).reversed());
        List<RecyclingStats.CentreRow> topCentres = centres.stream().limit(TOP_CENTRES).toList();

        // Day by day
        Map<LocalDate, Double> kgByDay = sumBy(rows, RecycledRow::day, RecycledRow::kg);
        Map<LocalDate, Long> pointsByDay = rows.stream()
                .collect(Collectors.groupingBy(RecycledRow::day, Collectors.summingLong(RecycledRow::points)));
        List<RecyclingStats.DailyKg> daily = new ArrayList<>();
        for (LocalDate day = filter.from(); !day.isAfter(filter.to()); day = day.plusDays(1)) {
            daily.add(new RecyclingStats.DailyKg(day.toString(), round(kgByDay.getOrDefault(day, 0.0)),
                    pointsByDay.getOrDefault(day, 0L)));
        }

        return new RecyclingStats(households.size(), dropOffs.size(), repository.countPendingDropOffs(filter),
                round(kg), points, repository.sumRedeemedPoints(filter), materials, topCentres, daily);
    }

    // ---------- Fleet (FR-AN-05) ----------

    @Override
    public FleetStats getFleet(AnalyticsFilter filter) {
        List<TripRow> trips = repository.findTrips(filter);
        List<CollectedRow> collected = repository.findCollected(filter, routingProperties.pickupLoadKg());
        PlanTotals plans = repository.findPlanTotals(filter);

        Map<Long, Double> collectedByTruck = sumBy(collected.stream().filter(r -> r.truckId() != null).toList(),
                CollectedRow::truckId, CollectedRow::kg);

        Map<Long, List<TripRow>> tripsByTruck = trips.stream()
                .collect(Collectors.groupingBy(TripRow::truckId, LinkedHashMap::new, Collectors.toList()));
        List<FleetStats.TruckRow> trucks = new ArrayList<>();
        double totalKm = 0;
        for (List<TripRow> truckTrips : tripsByTruck.values()) {
            TripRow first = truckTrips.get(0);
            double km = truckTrips.stream().mapToDouble(AnalyticsServiceImpl::tripKm).sum();
            totalKm += km;
            trucks.add(new FleetStats.TruckRow(first.truckId(), first.registrationNumber(), truckTrips.size(),
                    round(km), round(fuel(km)), round(collectedByTruck.getOrDefault(first.truckId(), 0.0))));
        }
        trucks.sort(Comparator.comparing(FleetStats.TruckRow::registrationNumber));

        double collectedKg = collected.stream().mapToDouble(CollectedRow::kg).sum();
        double optimizedKm = plans.optimizedMetres() / 1000.0;
        double baselineKm = plans.baselineMetres() / 1000.0;
        double savedKm = Math.max(0, baselineKm - optimizedKm);

        return new FleetStats(trips.size(), round(totalKm), round(fuel(totalKm)), round(collectedKg),
                plans.plans(), round(optimizedKm), round(baselineKm), round(savedKm),
                percent(savedKm, baselineKm), trucks);
    }

    // The GPS trail when the driver shared their location, otherwise the planned distance
    private static double tripKm(TripRow trip) {
        if (trip.gpsMetres() > 0) {
            return trip.gpsMetres() / 1000.0;
        }
        return trip.plannedMetres() == null ? 0 : trip.plannedMetres() / 1000.0;
    }

    private double fuel(double km) {
        return properties.kmPerLitre() <= 0 ? 0 : km / properties.kmPerLitre();
    }

    // ---------- Report for CSV / PDF export (FR-AN-07) ----------

    @Override
    public Report buildReport(AnalyticsFilter filter, boolean recyclingOnly) {
        List<ReportTable> tables = new ArrayList<>();
        RecyclingStats recycling = getRecycling(filter);

        if (!recyclingOnly) {
            OverviewResponse overview = getOverview(filter);
            ComplaintStats complaints = getComplaints(filter);
            FleetStats fleet = getFleet(filter);
            OverviewResponse.Kpis k = overview.kpis();

            tables.add(new ReportTable("Summary", List.of("Indicator", "Value"), List.of(
                    List.of("Collections due", num(k.scheduledCollections())),
                    List.of("Collections completed", num(k.completedCollections())),
                    List.of("Missed collections", num(k.missedCollections())),
                    List.of("Completion rate", pct(k.completionRate())),
                    List.of("Ward coverage", pct(k.coverageRate()) + " (" + k.wardsServed() + " of "
                            + k.wardsScheduled() + " wards)"),
                    List.of("Routes completed", num(k.routesCompleted())),
                    List.of("Special pickups completed", num(k.pickupsCompleted())),
                    List.of("Waste collected (kg, estimated)", num(k.tonnageKg())),
                    List.of("Recyclables recovered (kg)", num(k.recycledKg())),
                    List.of("Recycling rate", pct(k.recyclingRate())),
                    List.of("Complaints received", num(k.complaints())),
                    List.of("Complaints still open", num(k.openComplaints())),
                    List.of("Average resolution time (hours)", complaints.averageResolutionHours() == null
                            ? "-" : num(complaints.averageResolutionHours())),
                    List.of("SLA compliance", complaints.slaCompliance() == null
                            ? "-" : pct(complaints.slaCompliance())),
                    List.of("Distance driven (km)", num(fleet.distanceKm())),
                    List.of("Fuel used (litres, estimated)", num(fleet.fuelLitres())),
                    List.of("Distance saved by route optimization (km)", num(fleet.savedKm()) + " ("
                            + pct(fleet.savedPercent()) + ")"))));

            tables.add(new ReportTable("Wards",
                    List.of("Ward", "Council", "Due", "Completed", "Rate", "Collected kg", "Recycled kg", "Complaints"),
                    overview.wards().stream().map(w -> List.of(w.wardName(), w.councilName(), num(w.scheduled()),
                            num(w.completed()), pct(w.completionRate()), num(w.tonnageKg()), num(w.recycledKg()),
                            num(w.complaints()))).toList()));

            tables.add(new ReportTable("Waste types", List.of("Waste type", "Collected kg", "Recycled kg"),
                    overview.wasteTypes().stream().map(t -> List.of(t.name(), num(t.collectedKg()),
                            num(t.recycledKg()))).toList()));

            tables.add(new ReportTable("Day by day",
                    List.of("Date", "Due", "Completed", "Collected kg", "Recycled kg"),
                    overview.daily().stream().map(d -> List.of(d.date(), num(d.scheduled()), num(d.completed()),
                            num(d.tonnageKg()), num(d.recycledKg()))).toList()));

            tables.add(new ReportTable("Complaints by category", List.of("Category", "Complaints"),
                    complaints.byCategory().stream().map(c -> List.of(label(c.key()), num(c.count()))).toList()));

            tables.add(new ReportTable("Trucks",
                    List.of("Truck", "Trips", "Distance km", "Fuel litres", "Collected kg"),
                    fleet.trucks().stream().map(t -> List.of(t.registrationNumber(), num(t.trips()),
                            num(t.distanceKm()), num(t.fuelLitres()), num(t.collectedKg()))).toList()));
        }

        tables.add(new ReportTable("Reward programme", List.of("Indicator", "Value"), List.of(
                List.of("Active households", num(recycling.activeParticipants())),
                List.of("Drop-offs credited", num(recycling.dropOffs())),
                List.of("Drop-offs waiting for review", num(recycling.pendingReview())),
                List.of("Recycled (kg)", num(recycling.recycledKg())),
                List.of("Points issued", num(recycling.pointsIssued())),
                List.of("Points redeemed", num(recycling.pointsRedeemed())))));

        tables.add(new ReportTable("Recycled materials", List.of("Material", "kg", "Points"),
                recycling.materials().stream().map(m -> List.of(m.name(), num(m.kg()), num(m.points()))).toList()));

        tables.add(new ReportTable("Top collection centres", List.of("Centre", "Drop-offs", "kg", "Points"),
                recycling.topCentres().stream().map(c -> List.of(c.name(), num(c.dropOffs()), num(c.kg()),
                        num(c.points()))).toList()));

        String title = recyclingOnly ? "EcoCycle LK recycling report" : "EcoCycle LK analytics report";
        return new Report(title, describe(filter), tables);
    }

    // "2026-11-01 to 2026-11-30 · Colombo MC · Ward 5 · Plastic"
    private String describe(AnalyticsFilter filter) {
        List<String> parts = new ArrayList<>();
        parts.add(filter.from() + " to " + filter.to());
        if (filter.wardId() != null) {
            repository.findWards(filter).stream().findFirst()
                    .ifPresent(w -> parts.add(w.councilName() + " · " + w.wardName()));
        } else if (filter.councilId() != null) {
            parts.add(Objects.requireNonNullElse(repository.findCouncilName(filter.councilId()), "Unknown council"));
        } else {
            parts.add("All councils");
        }
        if (filter.wasteTypeId() != null) {
            parts.add(Objects.requireNonNullElse(repository.findWasteTypeName(filter.wasteTypeId()), "Unknown type"));
        }
        if (filter.truckId() != null) {
            parts.add("Truck " + Objects.requireNonNullElse(
                    repository.findTruckRegistration(filter.truckId()), "#" + filter.truckId()));
        }
        return String.join(" · ", parts);
    }

    // ---------- Helpers ----------

    private List<CollectionDay> findCollectionDays(AnalyticsFilter filter) {
        // Only days up to today are "due". A period fully in the future has nothing due yet.
        LocalDate dueTo = filter.to().isAfter(today()) ? today() : filter.to();
        if (dueTo.isBefore(filter.from())) {
            return List.of();
        }
        return repository.findCollectionDays(filter, dueTo);
    }

    private static <T, K> Map<K, Double> sumBy(List<T> rows, Function<T, K> key,
                                               ToDoubleFunction<T> value) {
        Map<K, Double> sums = new HashMap<>();
        for (T row : rows) {
            sums.merge(key.apply(row), value.applyAsDouble(row), Double::sum);
        }
        return sums;
    }

    private static boolean isClosed(String status) {
        return ComplaintStatus.valueOf(status).isClosed();
    }

    private static LocalDate localDay(Instant instant) {
        return instant.atZone(SRI_LANKA).toLocalDate();
    }

    private static LocalDate today() {
        return LocalDate.now(SRI_LANKA);
    }

    // part / whole as a %, one decimal. 0 when there is nothing to divide by.
    static double percent(double part, double whole) {
        return whole <= 0 ? 0 : round(part * 100.0 / whole);
    }

    static double round(double value) {
        return Math.round(value * 10.0) / 10.0;
    }

    private static String num(double value) {
        if (value == Math.rint(value)) {
            return String.valueOf((long) value);
        }
        return String.format(Locale.ROOT, "%.1f", value);
    }

    private static String pct(double value) {
        return num(value) + "%";
    }

    // MISSED_PICKUP -> Missed pickup
    private static String label(String code) {
        String text = code.replace('_', ' ').toLowerCase(Locale.ROOT);
        return Character.toUpperCase(text.charAt(0)) + text.substring(1);
    }
}