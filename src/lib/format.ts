import type {EmploymentStatus, PayRunStatus} from '../types/payroll.ts';

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const compactCurrencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export function formatCurrency(value: number): string {
  return currencyFormatter.format(Number.isFinite(value) ? value : 0);
}

export function formatCurrencyWhole(value: number): string {
  return compactCurrencyFormatter.format(Number.isFinite(value) ? value : 0);
}

export function formatDate(isoDate: string): string {
  if (!isoDate) return '—';
  const [year, month, day] = isoDate.slice(0, 10).split('-').map(Number);
  if (!year || !month || !day) return isoDate;
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatEmploymentStatus(status: EmploymentStatus): {
  label: string;
  textClass: string;
} {
  switch (status) {
    case 'ACTIVE':
      return {label: 'Active', textClass: 'text-emerald-700'};
    case 'ON_LEAVE':
      return {label: 'On Leave', textClass: 'text-amber-700'};
    case 'TERMINATED':
      return {label: 'Inactive', textClass: 'text-rose-700'};
  }
}

export function formatPayRunStatus(status: PayRunStatus): {
  label: string;
  textClass: string;
} {
  switch (status) {
    case 'PAID':
      return {label: 'Paid', textClass: 'text-emerald-700'};
    case 'APPROVED':
      return {label: 'Approved', textClass: 'text-teal-700'};
    case 'DRAFT':
      return {label: 'Draft', textClass: 'text-amber-700'};
  }
}

function escapeCsvCell(value: string | number): string {
  let str = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number>>
): void {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  const blob = new Blob([lines.join('\r\n')], {type: 'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export const DEPARTMENTS = ['Engineering', 'Finance', 'Design', 'Operations', 'People', 'Sales'];
