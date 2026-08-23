import { promises as fs } from 'fs';
import path from 'path';
import ExcelJS from 'exceljs';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { TicketStatus } from '@/lib/ticketTypes';

export const MAX_EXPORT_ROWS = 50000;

export type ExportFormat = 'excel' | 'pdf' | 'csv';

export interface TicketExportRow {
  ticket_number: string;
  title: string;
  creator_name: string | null;
  division_name: string | null;
  status: string;
  priority: string;
  created_at: string;
  completed_at: string | null;
}

export interface ExportSummary {
  total: number;
  byStatus: Record<string, number>;
}

export interface PdfReportOptions {
  dateFrom?: string;
  dateTo?: string;
  status?: TicketStatus;
  divisionName?: string;
}

const STATUS_LABELS: Record<string, string> = {
  OPEN: 'Open',
  PROCESS: 'In Progress',
  DONE: 'Resolved',
  REJECTED: 'Rejected',
};

const PRIORITY_LABELS: Record<string, string> = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  URGENT: 'Urgent',
};

const COLUMNS = [
  { header: 'Ticket Number', key: 'ticket_number', width: 18 },
  { header: 'Title', key: 'title', width: 40 },
  { header: 'Creator', key: 'creator_name', width: 22 },
  { header: 'Division', key: 'division_name', width: 16 },
  { header: 'Status', key: 'status', width: 14 },
  { header: 'Priority', key: 'priority', width: 12 },
  { header: 'Created Date', key: 'created_at', width: 20 },
  { header: 'Completed Date', key: 'completed_at', width: 20 },
];

// Brand palette — matches the app's blue/white identity.
const BRAND = {
  navy: [23, 37, 84] as [number, number, number],
  blue: [30, 64, 175] as [number, number, number],
  accentBlue: [59, 130, 246] as [number, number, number],
  panelBg: [248, 250, 252] as [number, number, number],
  panelBorder: [219, 234, 254] as [number, number, number],
  bodyText: [31, 41, 55] as [number, number, number],
  muted: [107, 114, 128] as [number, number, number],
  lightMuted: [156, 163, 175] as [number, number, number],
  hairline: [229, 231, 235] as [number, number, number],
};

const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function formatDate(iso: string | null): string {
  if (!iso) return '-';
  const date = new Date(iso);
  if (isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'UTC',
  }).format(date);
}

function formatHumanDate(value?: string): string {
  if (!value) return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return value;
  return `${Number(match[3])} ${MONTH_SHORT[Number(match[2]) - 1]} ${match[1]}`;
}

function formatRangeLabel(
  dateFrom?: string,
  dateTo?: string,
): string {
  const from = formatHumanDate(dateFrom);
  const to = formatHumanDate(dateTo);
  if (from && to) return `${from} – ${to}`;
  if (from) return `from ${from}`;
  if (to) return `up to ${to}`;
  return 'All time';
}

function formatDuration(hours: number): string {
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))}m`;
  if (hours < 48) return `${Math.round(hours * 10) / 10}h`;
  const days = Math.floor(hours / 24);
  const remHours = Math.round(hours % 24);
  return remHours > 0 ? `${days}d ${remHours}h` : `${days}d`;
}

function buildSummary(rows: TicketExportRow[]): {
  total: number;
  byStatus: Record<string, number>;
  byPriority: Record<string, number>;
  avgResolutionHours: number | null;
} {
  const byStatus: Record<string, number> = {};
  const byPriority: Record<string, number> = {};
  let totalResolutionHours = 0;
  let resolvedCount = 0;

  for (const row of rows) {
    byStatus[row.status] = (byStatus[row.status] ?? 0) + 1;
    byPriority[row.priority] = (byPriority[row.priority] ?? 0) + 1;
    if (row.status === 'DONE' && row.completed_at) {
      const created = new Date(row.created_at).getTime();
      const completed = new Date(row.completed_at).getTime();
      if (!isNaN(created) && !isNaN(completed) && completed >= created) {
        totalResolutionHours += (completed - created) / 3600000;
        resolvedCount += 1;
      }
    }
  }

  return {
    total: rows.length,
    byStatus,
    byPriority,
    avgResolutionHours:
      resolvedCount > 0 ? totalResolutionHours / resolvedCount : null,
  };
}

export function assertExportLimit(rowCount: number): void {
  if (rowCount > MAX_EXPORT_ROWS) {
    throw new Error(
      `Export is limited to ${MAX_EXPORT_ROWS.toLocaleString()} rows. Please narrow the date range or apply more filters.`
    );
  }
}

export async function generateExcelReport(
  rows: TicketExportRow[]
): Promise<Buffer> {
  assertExportLimit(rows.length);

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'IT Ticketing System';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Tickets');

  sheet.columns = COLUMNS;

  sheet.getRow(1).font = { bold: true };
  sheet.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFEFF6FF' },
  };
  sheet.getRow(1).border = {
    bottom: { style: 'thin', color: { argb: 'FFD1D5DB' } },
  };

  for (const row of rows) {
    sheet.addRow({
      ticket_number: row.ticket_number,
      title: row.title,
      creator_name: row.creator_name ?? '-',
      division_name: row.division_name ?? '-',
      status: STATUS_LABELS[row.status] ?? row.status,
      priority: PRIORITY_LABELS[row.priority] ?? row.priority,
      created_at: formatDate(row.created_at),
      completed_at: formatDate(row.completed_at),
    });
  }

  sheet.views = [{ state: 'frozen', ySplit: 1 }];

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}

function escapeCsvValue(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function generateCsvReport(rows: TicketExportRow[]): string {
  assertExportLimit(rows.length);

  const lines: string[] = [
    COLUMNS.map((column) => escapeCsvValue(column.header)).join(','),
  ];

  for (const row of rows) {
    const values = [
      row.ticket_number,
      row.title,
      row.creator_name ?? '-',
      row.division_name ?? '-',
      STATUS_LABELS[row.status] ?? row.status,
      PRIORITY_LABELS[row.priority] ?? row.priority,
      formatDate(row.created_at),
      formatDate(row.completed_at),
    ];
    lines.push(values.map((value) => escapeCsvValue(String(value))).join(','));
  }

  // UTF-8 BOM so Excel opens the file with correct encoding.
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}

async function loadCompanyLogo(): Promise<{ dataUri: string; aspect: number } | null> {
  try {
    const logoPath = path.join(process.cwd(), 'public', 'company-logo.png');
    const buffer = await fs.readFile(logoPath);

    // Parse PNG IHDR for intrinsic dimensions (no extra dependency).
    let aspect: number | null = null;
    if (buffer.length >= 24 && buffer.toString('ascii', 1, 4) === 'PNG') {
      const width = buffer.readUInt32BE(16);
      const height = buffer.readUInt32BE(20);
      if (width > 0 && height > 0) aspect = width / height;
    }

    return {
      dataUri: `data:image/png;base64,${buffer.toString('base64')}`,
      aspect: aspect ?? 1,
    };
  } catch {
    return null;
  }
}

function setOpacity(doc: jsPDF, opacity: number): boolean {
  const ctor = (
    doc as unknown as { GState?: new (options: { opacity: number }) => object }
  ).GState;
  if (!ctor) return false;
  try {
    doc.saveGraphicsState();
    doc.setGState(new ctor({ opacity }) as never);
    return true;
  } catch {
    return false;
  }
}

function drawWatermark(
  doc: jsPDF,
  pageWidth: number,
  pageHeight: number,
  logo: { dataUri: string; aspect: number } | null
): void {
  const maxBox = Math.min(pageWidth, pageHeight) * 0.32;

  if (logo) {
    let width = maxBox;
    let height = maxBox / logo.aspect;
    if (height > maxBox) {
      height = maxBox;
      width = maxBox * logo.aspect;
    }
    const x = (pageWidth - width) / 2;
    const y = (pageHeight - height) / 2;
    if (setOpacity(doc, 0.05)) {
      try {
        doc.addImage(logo.dataUri, 'PNG', x, y, width, height);
      } catch {
        // Ignore image rendering issues; fall through to nothing.
      }
      doc.restoreGraphicsState();
    }
    return;
  }

  // Fallback: subtle rotated "IT HELPDESK" text watermark.
  if (setOpacity(doc, 0.05)) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(52);
    doc.setTextColor(100, 116, 139);
    doc.text('IT HELPDESK', pageWidth / 2, pageHeight / 2, {
      align: 'center',
      angle: 45,
    });
    doc.restoreGraphicsState();
  }
}

function drawPageHeaderBand(doc: jsPDF, pageWidth: number): void {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...BRAND.muted);
  doc.text('PERIKANAN INDONESIA  ·  IT HELPDESK', 40, 26);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...BRAND.lightMuted);
  doc.text('Internal Ticket Report', pageWidth - 40, 26, { align: 'right' });

  doc.setDrawColor(...BRAND.hairline);
  doc.setLineWidth(0.75);
  doc.line(40, 33, pageWidth - 40, 33);
}

export async function generatePdfReport(
  rows: TicketExportRow[],
  options: PdfReportOptions
): Promise<Uint8Array> {
  assertExportLimit(rows.length);

  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  const logo = await loadCompanyLogo();
  const summary = buildSummary(rows);

  // Page 1: watermark behind everything else.
  drawWatermark(doc, pageWidth, pageHeight, logo);
  drawPageHeaderBand(doc, pageWidth);

  // Title block.
  let textX = 40;
  if (logo) {
    const logoHeight = 34;
    const logoWidth = Math.min(120, logoHeight * logo.aspect);
    try {
      doc.addImage(logo.dataUri, 'PNG', 40, 46, logoWidth, logoHeight);
      textX = 40 + logoWidth + 14;
    } catch {
      textX = 40;
    }
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(...BRAND.navy);
  doc.text('IT Helpdesk — Ticket Report', textX, 60);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...BRAND.muted);
  doc.text('Perikanan Indonesia · Internal IT Helpdesk', textX, 74);

  // Meta line.
  const generatedAt = `${new Date().toISOString().replace('T', ' ').slice(0, 16)} UTC`;
  const filterBits = [
    `Period: ${formatRangeLabel(options.dateFrom, options.dateTo)}`,
    options.status ? `Status: ${STATUS_LABELS[options.status] ?? options.status}` : null,
    options.divisionName ? `Division: ${options.divisionName}` : null,
  ].filter(Boolean);
  doc.setFontSize(8.5);
  doc.setTextColor(...BRAND.muted);
  doc.text(`Generated ${generatedAt}   ·   ${filterBits.join('   ·   ')}`, 40, 96);

  // Summary panel.
  const panelX = 40;
  const panelY = 108;
  const panelWidth = pageWidth - 80;
  const panelHeight = 66;
  doc.setFillColor(...BRAND.panelBg);
  doc.setDrawColor(...BRAND.panelBorder);
  doc.setLineWidth(0.75);
  doc.roundedRect(panelX, panelY, panelWidth, panelHeight, 6, 6, 'FD');

  const metricColumns = [
    { label: 'TOTAL', value: String(summary.total) },
    { label: 'OPEN', value: String(summary.byStatus['OPEN'] ?? 0) },
    { label: 'IN PROGRESS', value: String(summary.byStatus['PROCESS'] ?? 0) },
    { label: 'RESOLVED', value: String(summary.byStatus['DONE'] ?? 0) },
    { label: 'REJECTED', value: String(summary.byStatus['REJECTED'] ?? 0) },
  ];
  const columnWidth = panelWidth / metricColumns.length;

  metricColumns.forEach((metric, index) => {
    const centerX = panelX + columnWidth * index + columnWidth / 2;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...BRAND.lightMuted);
    doc.text(metric.label, centerX, panelY + 20, { align: 'center' });
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(...BRAND.navy);
    doc.text(metric.value, centerX, panelY + 38, { align: 'center' });
  });

  const avgLabelX = panelX + 18;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...BRAND.lightMuted);
  doc.text('AVG RESOLUTION TIME', avgLabelX, panelY + 54);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...BRAND.blue);
  doc.text(
    summary.avgResolutionHours !== null
      ? formatDuration(summary.avgResolutionHours)
      : '—',
    avgLabelX + 92,
    panelY + 54
  );

  const prioritySummary = ['LOW', 'MEDIUM', 'HIGH', 'URGENT']
    .map((key) => `${PRIORITY_LABELS[key]}: ${summary.byPriority[key] ?? 0}`)
    .join('   ·   ');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...BRAND.muted);
  doc.text(prioritySummary || 'No priorities recorded', panelX + panelWidth - 18, panelY + 54, {
    align: 'right',
  });

  // Ticket table.
  autoTable(doc, {
    startY: panelY + panelHeight + 20,
    head: [['Ticket Number', 'Title', 'Creator', 'Division', 'Status', 'Priority', 'Created', 'Completed']],
    body: rows.map((row) => [
      row.ticket_number,
      row.title.length > 60 ? `${row.title.slice(0, 57)}...` : row.title,
      row.creator_name ?? '-',
      row.division_name ?? '-',
      STATUS_LABELS[row.status] ?? row.status,
      PRIORITY_LABELS[row.priority] ?? row.priority,
      formatDate(row.created_at),
      formatDate(row.completed_at),
    ]),
    theme: 'striped',
    styles: {
      font: 'helvetica',
      fontSize: 8,
      cellPadding: 4,
      textColor: BRAND.bodyText,
    },
    headStyles: {
      fillColor: BRAND.blue,
      textColor: 255,
      fontStyle: 'bold',
      fontSize: 8,
    },
    alternateRowStyles: {
      fillColor: BRAND.panelBg,
    },
    columnStyles: {
      0: { cellWidth: 82 },
      1: { cellWidth: 'auto' },
      2: { cellWidth: 90 },
      3: { cellWidth: 72 },
      4: { cellWidth: 58 },
      5: { cellWidth: 48 },
      6: { cellWidth: 88 },
      7: { cellWidth: 88 },
    },
    willDrawPage: (data) => {
      if (data.pageNumber === 1) return;
      drawWatermark(doc, pageWidth, pageHeight, logo);
      drawPageHeaderBand(doc, pageWidth);
    },
  });

  // Footers on every page.
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(...BRAND.hairline);
    doc.setLineWidth(0.75);
    doc.line(40, pageHeight - 32, pageWidth - 40, pageHeight - 32);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...BRAND.lightMuted);
    doc.text(
      `Generated ${generatedAt}  ·  Perikanan Indonesia IT Helpdesk`,
      40,
      pageHeight - 19
    );
    const pageLabel = `Page ${i} of ${pageCount}`;
    doc.text(pageLabel, pageWidth - 40, pageHeight - 19, { align: 'right' });
  }

  return doc.output('arraybuffer') as unknown as Uint8Array;
}
