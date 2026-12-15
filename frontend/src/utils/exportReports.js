import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { formatDate } from './format';

export function exportToPDF({ title, companyName = 'Construction Pro Manager', columns, rows, summaryLines = [] }) {
  const doc = new jsPDF({ orientation: columns.length > 6 ? 'landscape' : 'portrait' });

  doc.setFillColor(15, 23, 42); // Navy 900
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.text(companyName, 14, 11);
  doc.setFontSize(10);
  doc.setTextColor(249, 115, 22); // Accent Orange
  doc.text(`${title}  |  Generated: ${formatDate(new Date())}`, 14, 18);

  autoTable(doc, {
    startY: 30,
    head: [columns.map((c) => c.header)],
    body: rows.map((row) => columns.map((c) => row[c.key] ?? '')),
    headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontSize: 9 },
    bodyStyles: { fontSize: 8.5 },
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });

  if (summaryLines.length > 0) {
    const finalY = (doc.lastAutoTable?.finalY || 40) + 10;
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(10);
    summaryLines.forEach((line, idx) => {
      doc.text(line, 14, finalY + idx * 6);
    });
  }

  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  doc.save(`${slug}-${formatDate(new Date())}.pdf`);
}

export function exportToExcel({ title, columns, rows }) {
  const formattedRows = rows.map((row) => {
    const obj = {};
    columns.forEach((c) => {
      obj[c.header] = row[c.key] ?? '';
    });
    return obj;
  });

  const worksheet = XLSX.utils.json_to_sheet(formattedRows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Report');
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  XLSX.writeFile(workbook, `${slug}-${formatDate(new Date())}.xlsx`);
}
