package lk.ecocycle.backend.analytics.report;

import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.util.List;

// Writes a report as CSV. Every table comes one after the other with its title on top,
// so the whole report opens in Excel as one sheet.
@Component
public class CsvReportWriter {

    // Excel needs this mark at the start to read Sinhala / Tamil text correctly
    private static final String UTF8_BOM = "﻿";

    public byte[] write(Report report) {
        StringBuilder csv = new StringBuilder(UTF8_BOM);
        line(csv, List.of(report.title()));
        line(csv, List.of(report.subtitle()));
        for (Report.ReportTable table : report.tables()) {
            csv.append("\r\n");
            line(csv, List.of(table.title()));
            line(csv, table.headers());
            if (table.rows().isEmpty()) {
                line(csv, List.of("No data"));
            }
            for (List<String> row : table.rows()) {
                line(csv, row);
            }
        }
        return csv.toString().getBytes(StandardCharsets.UTF_8);
    }

    private static void line(StringBuilder csv, List<String> cells) {
        for (int i = 0; i < cells.size(); i++) {
            if (i > 0) {
                csv.append(',');
            }
            csv.append(escape(cells.get(i)));
        }
        csv.append("\r\n");
    }

    // Quotes a cell when it has a comma, quote or new line. A leading = + - @ is made safe
    // so Excel does not run it as a formula.
    static String escape(String value) {
        if (value == null) {
            return "";
        }
        String safe = value;
        if (!safe.isEmpty() && "=+-@".indexOf(safe.charAt(0)) >= 0 && !isNumber(safe)) {
            safe = "'" + safe;
        }
        if (safe.contains(",") || safe.contains("\"") || safe.contains("\n") || safe.contains("\r")) {
            return '"' + safe.replace("\"", "\"\"") + '"';
        }
        return safe;
    }

    private static boolean isNumber(String value) {
        try {
            Double.parseDouble(value);
            return true;
        } catch (NumberFormatException e) {
            return false;
        }
    }
}