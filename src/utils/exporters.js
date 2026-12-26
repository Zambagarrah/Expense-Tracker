import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { TX_TYPES } from '../constants';
import { formatCurrency, formatDate, todayISO } from './format';
import { summarize } from './analytics';

const CSV_HEADERS = ['Date', 'Type', 'Description', 'Category', 'Amount', 'Note'];

function escapeCSV(value) {
  const str = value === null || value === undefined ? '' : String(value);
  return /[",\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

function categoryName(categories, id) {
  return categories.find((c) => c.id === id)?.name ?? id ?? 'Uncategorised';
}

/** Serialises transactions to a CSV string (RFC 4180 style escaping). */
export function toCSV(transactions = [], categories = []) {
  const rows = transactions.map((tx) => [
    tx.date,
    tx.type === TX_TYPES.INCOME ? 'Income' : 'Expense',
    tx.description,
    categoryName(categories, tx.category),
    (Number(tx.amount) || 0).toFixed(2),
    tx.note ?? '',
  ]);
  return [CSV_HEADERS, ...rows].map((row) => row.map(escapeCSV).join(',')).join('\r\n');
}

/** Minimal RFC 4180 CSV parser (handles quoted fields and embedded newlines). */
export function parseCSV(text = '') {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  const pushField = () => {
    row.push(field);
    field = '';
  };
  const pushRow = () => {
    pushField();
    if (row.some((cell) => cell.trim() !== '')) rows.push(row);
    row = [];
  };

  const input = String(text).replace(/^\uFEFF/, '');
  for (let i = 0; i < input.length; i += 1) {
    const char = input[i];
    if (inQuotes) {
      if (char === '"') {
        if (input[i + 1] === '"') {
          field += '"';
          i += 1;
        } else inQuotes = false;
      } else field += char;
      continue;
    }
    if (char === '"') inQuotes = true;
    else if (char === ',') pushField();
    else if (char === '\n') pushRow();
    else if (char !== '\r') field += char;
  }
  if (field !== '' || row.length) pushRow();
  return rows;
}

/** Converts parsed CSV rows into raw transaction objects using header names. */
export function csvToTransactions(text = '') {
  const rows = parseCSV(text);
  if (rows.length < 2) return [];

  const headers = rows[0].map((h) => h.trim().toLowerCase());
  const index = (...names) => headers.findIndex((h) => names.includes(h));

  const dateIdx = index('date');
  const typeIdx = index('type');
  const descIdx = index('description', 'name', 'name/source');
  const catIdx = index('category');
  const amountIdx = index('amount', 'amount (kes)', 'value');
  const noteIdx = index('note', 'notes');

  return rows.slice(1).map((cells) => ({
    date: dateIdx >= 0 ? cells[dateIdx]?.trim() : '',
    type: typeIdx >= 0 ? cells[typeIdx]?.trim() : 'expense',
    description: descIdx >= 0 ? cells[descIdx]?.trim() : '',
    category: catIdx >= 0 ? cells[catIdx]?.trim() : '',
    amount: amountIdx >= 0 ? Number(String(cells[amountIdx] ?? '').replace(/[^0-9.-]/g, '')) : 0,
    note: noteIdx >= 0 ? cells[noteIdx]?.trim() : '',
  }));
}

export function downloadBlob(content, filename, mime) {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportCSV(transactions, categories, filename = `transactions-${todayISO()}.csv`) {
  downloadBlob(toCSV(transactions, categories), filename, 'text/csv;charset=utf-8;');
  return filename;
}

export function exportJSON(state, filename = `expense-tracker-backup-${todayISO()}.json`) {
  downloadBlob(JSON.stringify(state, null, 2), filename, 'application/json');
  return filename;
}

/**
 * Builds a real, text-based PDF statement (searchable + selectable) rather than
 * a screenshot, so it stays legible at any zoom and works in every theme.
 */
export function exportPDF(transactions, categories, options = {}) {
  const {
    currency = 'KES',
    initialBalance = 0,
    title = 'Expense Report',
    filename = `expense-report-${todayISO()}.pdf`,
    rangeLabel = 'All time',
  } = options;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const totals = summarize(transactions, initialBalance);
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFontSize(18);
  doc.text(title, 40, 46);
  doc.setFontSize(10);
  doc.setTextColor(110);
  doc.text(`Generated ${formatDate(todayISO())}  •  ${rangeLabel}  •  ${transactions.length} transactions`, 40, 64);

  doc.setTextColor(20);
  doc.setFontSize(11);
  const summaryLines = [
    `Income: ${formatCurrency(totals.income, currency)}`,
    `Expenses: ${formatCurrency(totals.expense, currency)}`,
    `Net: ${formatCurrency(totals.net, currency)}`,
  ];
  if (Number(initialBalance) > 0) {
    summaryLines.push(`Closing balance: ${formatCurrency(totals.balance, currency)}`);
  }
  summaryLines.forEach((line, i) => doc.text(line, 40 + (i % 2) * (pageWidth / 2 - 40), 92 + Math.floor(i / 2) * 16));

  autoTable(doc, {
    startY: 132,
    head: [['Date', 'Type', 'Description', 'Category', `Amount (${currency})`]],
    body: transactions.map((tx) => [
      formatDate(tx.date),
      tx.type === TX_TYPES.INCOME ? 'Income' : 'Expense',
      tx.description,
      categoryName(categories, tx.category),
      `${tx.type === TX_TYPES.INCOME ? '+' : '-'}${(Number(tx.amount) || 0).toFixed(2)}`,
    ]),
    styles: { fontSize: 9, cellPadding: 5 },
    headStyles: { fillColor: [13, 110, 253], textColor: 255 },
    alternateRowStyles: { fillColor: [245, 247, 250] },
    columnStyles: { 4: { halign: 'right' } },
    didDrawPage: () => {
      const page = doc.internal.getNumberOfPages();
      doc.setFontSize(8);
      doc.setTextColor(140);
      doc.text(`Page ${page}`, pageWidth - 60, doc.internal.pageSize.getHeight() - 20);
    },
  });

  doc.save(filename);
  return filename;
}
