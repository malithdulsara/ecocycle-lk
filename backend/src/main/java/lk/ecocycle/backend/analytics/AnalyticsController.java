package lk.ecocycle.backend.analytics;

import lk.ecocycle.backend.analytics.dto.ComplaintStats;
import lk.ecocycle.backend.analytics.dto.FleetStats;
import lk.ecocycle.backend.analytics.dto.OverviewResponse;
import lk.ecocycle.backend.analytics.dto.RecyclingStats;
import lk.ecocycle.backend.analytics.report.CsvReportWriter;
import lk.ecocycle.backend.analytics.report.PdfReportWriter;
import lk.ecocycle.backend.analytics.report.Report;
import lk.ecocycle.backend.common.ApiResponse;
import lk.ecocycle.backend.common.exception.BadRequestException;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

// Municipal analytics dashboard (SRS FR-AN-01 to FR-AN-07).
// Every endpoint takes the same filters: ?from=2026-11-01&to=2026-11-30&councilId=&wardId=&wasteTypeId=&truckId=
// (all optional; the default period is the last 30 days).
@RestController
@RequestMapping("/api/v1/analytics")
public class AnalyticsController {

    private final AnalyticsService analyticsService;
    private final CsvReportWriter csvWriter;
    private final PdfReportWriter pdfWriter;

    public AnalyticsController(AnalyticsService analyticsService, CsvReportWriter csvWriter,
                               PdfReportWriter pdfWriter) {
        this.analyticsService = analyticsService;
        this.csvWriter = csvWriter;
        this.pdfWriter = pdfWriter;
    }

    // Collections, tonnage and recycling KPIs, day-by-day trend, wards and waste types
    @GetMapping("/overview")
    @PreAuthorize("hasAnyRole('ADMIN', 'COUNCIL_OFFICER')")
    public ApiResponse<OverviewResponse> overview(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) Long councilId,
            @RequestParam(required = false) Long wardId,
            @RequestParam(required = false) Long wasteTypeId,
            @RequestParam(required = false) Long truckId) {
        AnalyticsFilter filter = analyticsService.resolveFilter(from, to, councilId, wardId, wasteTypeId, truckId);
        return ApiResponse.ok(analyticsService.getOverview(filter));
    }

    @GetMapping("/complaints")
    @PreAuthorize("hasAnyRole('ADMIN', 'COUNCIL_OFFICER')")
    public ApiResponse<ComplaintStats> complaints(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) Long councilId,
            @RequestParam(required = false) Long wardId) {
        AnalyticsFilter filter = analyticsService.resolveFilter(from, to, councilId, wardId, null, null);
        return ApiResponse.ok(analyticsService.getComplaints(filter));
    }

    // Recycling company managers can see this one too
    @GetMapping("/recycling")
    @PreAuthorize("hasAnyRole('ADMIN', 'COUNCIL_OFFICER', 'RECYCLER_MANAGER')")
    public ApiResponse<RecyclingStats> recycling(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) Long councilId,
            @RequestParam(required = false) Long wardId,
            @RequestParam(required = false) Long wasteTypeId) {
        AnalyticsFilter filter = analyticsService.resolveFilter(from, to, councilId, wardId, wasteTypeId, null);
        return ApiResponse.ok(analyticsService.getRecycling(filter));
    }

    @GetMapping("/fleet")
    @PreAuthorize("hasAnyRole('ADMIN', 'COUNCIL_OFFICER')")
    public ApiResponse<FleetStats> fleet(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) Long councilId,
            @RequestParam(required = false) Long wardId,
            @RequestParam(required = false) Long wasteTypeId,
            @RequestParam(required = false) Long truckId) {
        AnalyticsFilter filter = analyticsService.resolveFilter(from, to, councilId, wardId, wasteTypeId, truckId);
        return ApiResponse.ok(analyticsService.getFleet(filter));
    }

    // The whole report as a file: ?format=csv (opens in Excel) or ?format=pdf
    @GetMapping("/export")
    @PreAuthorize("hasAnyRole('ADMIN', 'COUNCIL_OFFICER', 'RECYCLER_MANAGER')")
    public ResponseEntity<byte[]> export(
            Authentication auth,
            @RequestParam(defaultValue = "csv") String format,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) Long councilId,
            @RequestParam(required = false) Long wardId,
            @RequestParam(required = false) Long wasteTypeId,
            @RequestParam(required = false) Long truckId) {
        AnalyticsFilter filter = analyticsService.resolveFilter(from, to, councilId, wardId, wasteTypeId, truckId);
        boolean recyclingOnly = auth.getAuthorities().stream()
                .noneMatch(a -> a.getAuthority().equals("ROLE_ADMIN") || a.getAuthority().equals("ROLE_COUNCIL_OFFICER"));
        Report report = analyticsService.buildReport(filter, recyclingOnly);

        String baseName = "ecocycle-report-" + filter.from() + "-to-" + filter.to();
        return switch (format.toLowerCase()) {
            case "csv" -> file(csvWriter.write(report), baseName + ".csv", new MediaType("text", "csv"));
            case "pdf" -> file(pdfWriter.write(report), baseName + ".pdf", MediaType.APPLICATION_PDF);
            default -> throw new BadRequestException("Format must be csv or pdf");
        };
    }

    private static ResponseEntity<byte[]> file(byte[] content, String fileName, MediaType type) {
        return ResponseEntity.ok()
                .contentType(type)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(fileName).build().toString())
                .body(content);
    }
}