package lk.ecocycle.backend.analytics.report;

import java.util.List;

// A finished report: a title, a line that says what it covers, and some tables.
// The same Report is written as CSV or PDF.
public record Report(String title, String subtitle, List<ReportTable> tables) {

    public record ReportTable(String title, List<String> headers, List<List<String>> rows) {
    }
}