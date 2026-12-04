package lk.ecocycle.backend.analytics.report;

import org.openpdf.text.Document;
import org.openpdf.text.Element;
import org.openpdf.text.Font;
import org.openpdf.text.PageSize;
import org.openpdf.text.Paragraph;
import org.openpdf.text.Phrase;
import org.openpdf.text.Rectangle;
import org.openpdf.text.pdf.PdfPCell;
import org.openpdf.text.pdf.PdfPTable;
import org.openpdf.text.pdf.PdfWriter;
import org.springframework.stereotype.Component;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

// Writes a report as an A4 PDF with OpenPDF: a green title, then one table per section
@Component
public class PdfReportWriter {

    private static final Color BRAND = new Color(5, 150, 105);       // brand-600
    private static final Color HEADER_BG = new Color(236, 253, 245);  // brand-50
    private static final Color BORDER = new Color(226, 232, 240);     // slate-200
    private static final Color MUTED = new Color(100, 116, 139);      // slate-500

    private static final Font TITLE = new Font(Font.HELVETICA, 18, Font.BOLD, BRAND);
    private static final Font SUBTITLE = new Font(Font.HELVETICA, 10, Font.NORMAL, MUTED);
    private static final Font SECTION = new Font(Font.HELVETICA, 12, Font.BOLD, Color.DARK_GRAY);
    private static final Font HEADER = new Font(Font.HELVETICA, 9, Font.BOLD, Color.DARK_GRAY);
    private static final Font CELL = new Font(Font.HELVETICA, 9, Font.NORMAL, Color.DARK_GRAY);

    private static final DateTimeFormatter GENERATED_AT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

    public byte[] write(Report report) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        Document document = new Document(PageSize.A4, 36, 36, 40, 40);
        PdfWriter.getInstance(document, out);
        document.open();

        document.add(new Paragraph(report.title(), TITLE));
        document.add(new Paragraph(report.subtitle(), SUBTITLE));
        String generated = "Generated " + ZonedDateTime.now(ZoneId.of("Asia/Colombo")).format(GENERATED_AT)
                + " by EcoCycle LK";
        document.add(new Paragraph(generated, SUBTITLE));

        for (Report.ReportTable table : report.tables()) {
            Paragraph heading = new Paragraph(table.title(), SECTION);
            heading.setSpacingBefore(14);
            heading.setSpacingAfter(6);
            document.add(heading);
            document.add(toPdfTable(table));
        }

        document.close();
        return out.toByteArray();
    }

    private static PdfPTable toPdfTable(Report.ReportTable table) {
        int columns = table.headers().size();
        PdfPTable pdfTable = new PdfPTable(columns);
        pdfTable.setWidthPercentage(100);
        pdfTable.setHeaderRows(1); // repeat the header row on every page

        for (int i = 0; i < columns; i++) {
            PdfPCell cell = cell(table.headers().get(i), HEADER);
            cell.setBackgroundColor(HEADER_BG);
            // The first column is a name, the others are numbers: right-aligned
            if (i > 0) {
                cell.setHorizontalAlignment(Element.ALIGN_RIGHT);
            }
            pdfTable.addCell(cell);
        }
        if (table.rows().isEmpty()) {
            PdfPCell empty = cell("No data for this period", CELL);
            empty.setColspan(columns);
            pdfTable.addCell(empty);
        }
        for (List<String> row : table.rows()) {
            for (int i = 0; i < columns; i++) {
                String value = i < row.size() ? row.get(i) : "";
                PdfPCell cell = cell(value, CELL);
                if (i > 0) {
                    cell.setHorizontalAlignment(Element.ALIGN_RIGHT);
                }
                pdfTable.addCell(cell);
            }
        }
        return pdfTable;
    }

    private static PdfPCell cell(String text, Font font) {
        PdfPCell cell = new PdfPCell(new Phrase(text == null ? "" : text, font));
        cell.setPadding(4);
        cell.setBorder(Rectangle.BOTTOM);
        cell.setBorderColor(BORDER);
        return cell;
    }
}