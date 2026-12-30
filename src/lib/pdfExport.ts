import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export interface PdfTableExportOptions {
  title: string;
  subtitle: string;
  filename: string;
  columns: string[];
  rows: Array<Array<string | number>>;
  summaryLines?: string[];
}

export function exportReportToPdf(options: PdfTableExportOptions): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });

  // Soft blue header bar
  doc.setFillColor(2, 132, 199);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 64, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('MediCare — Old Age Home Medication Management', 40, 30);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`${options.title}  |  Generated ${new Date().toLocaleString()}`, 40, 48);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(11);
  let y = 92;
  doc.text(options.subtitle, 40, y);
  y += 18;

  if (options.summaryLines && options.summaryLines.length > 0) {
    doc.setFontSize(10);
    doc.setTextColor(51, 65, 85);
    for (const line of options.summaryLines) {
      doc.text(line, 40, y);
      y += 14;
    }
    y += 6;
  }

  autoTable(doc, {
    startY: y,
    head: [options.columns],
    body: options.rows.map((r) => r.map((v) => String(v ?? '—'))),
    styles: {
      fontSize: 9,
      cellPadding: 6,
      textColor: [15, 23, 42],
    },
    headStyles: {
      fillColor: [224, 242, 254],
      textColor: [3, 105, 161],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    margin: { left: 40, right: 40 },
  });

  doc.save(options.filename.endsWith('.pdf') ? options.filename : `${options.filename}.pdf`);
}
