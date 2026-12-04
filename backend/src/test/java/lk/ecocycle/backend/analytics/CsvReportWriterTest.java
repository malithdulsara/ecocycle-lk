package lk.ecocycle.backend.analytics;

import lk.ecocycle.backend.analytics.report.CsvReportWriter;
import lk.ecocycle.backend.analytics.report.Report;
import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

// Plain unit tests (no database): run with ./mvnw test -Dtest=CsvReportWriterTest
class CsvReportWriterTest {

    private final CsvReportWriter writer = new CsvReportWriter();

    @Test
    void writesTablesWithQuotedCells() {
        Report report = new Report("Title", "2026-11-01 to 2026-11-30", List.of(
                new Report.ReportTable("Wards", List.of("Ward", "Collected kg"), List.of(
                        List.of("Ward 5, North", "120.5"),
                        List.of("Say \"hi\"", "3")))));

        String csv = new String(writer.write(report), StandardCharsets.UTF_8);

        assertTrue(csv.startsWith("﻿Title\r\n"));
        assertTrue(csv.contains("Ward,Collected kg\r\n"));
        assertTrue(csv.contains("\"Ward 5, North\",120.5\r\n"));
        assertTrue(csv.contains("\"Say \"\"hi\"\"\",3\r\n"));
    }

    @Test
    void emptyTableSaysNoData() {
        Report report = new Report("Title", "Period", List.of(
                new Report.ReportTable("Trucks", List.of("Truck", "Trips"), List.of())));

        String csv = new String(writer.write(report), StandardCharsets.UTF_8);

        assertTrue(csv.contains("Trucks\r\nTruck,Trips\r\nNo data\r\n"));
    }

    @Test
    void stopsExcelFormulas() {
        assertEquals("'=SUM(A1:A2)", firstLine("=SUM(A1:A2)"));
        assertEquals("-12.5", firstLine("-12.5")); // a negative number stays a number
    }

    @Test
    void percentAndRounding() {
        assertEquals(66.7, AnalyticsServiceImpl.percent(2, 3));
        assertEquals(0, AnalyticsServiceImpl.percent(5, 0));
        assertEquals(12.3, AnalyticsServiceImpl.round(12.34));
    }

    private String firstLine(String title) {
        String csv = new String(writer.write(new Report(title, "", List.of())), StandardCharsets.UTF_8);
        return csv.substring(1, csv.indexOf("\r\n"));
    }
}