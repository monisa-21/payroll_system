import {useMemo, useState} from 'react';
import {Download, FileText, Search} from 'lucide-react';
import type {PayrollRun, Payslip} from '../types/payroll.ts';
import {downloadCsv, formatCurrency, formatDate, formatPayRunStatus} from '../lib/format.ts';

interface PayslipsViewProps {
  payslips: Payslip[];
  runs: PayrollRun[];
  loading: boolean;
  onViewPayslip: (slip: Payslip) => void;
}

export function PayslipsView({payslips, runs, loading, onViewPayslip}: PayslipsViewProps) {
  const [search, setSearch] = useState('');
  const [runFilter, setRunFilter] = useState<string>('ALL');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payslips.filter((slip) => {
      if (runFilter !== 'ALL' && String(slip.payrollRunId) !== runFilter) return false;
      if (!q) return true;
      return (
        slip.employeeName.toLowerCase().includes(q) ||
        slip.employeeCode.toLowerCase().includes(q) ||
        slip.payPeriodLabel.toLowerCase().includes(q) ||
        slip.department.toLowerCase().includes(q)
      );
    });
  }, [payslips, search, runFilter]);

  const totals = useMemo(
    () =>
      filtered.reduce(
        (acc, slip) => ({
          gross: acc.gross + slip.grossPay,
          deductions: acc.deductions + slip.totalDeductions,
          net: acc.net + slip.netPay,
        }),
        {gross: 0, deductions: 0, net: 0}
      ),
    [filtered]
  );

  const handleExportCsv = () => {
    downloadCsv(
      'payledger-payslips.csv',
      [
        'Pay Period',
        'Pay Date',
        'Status',
        'Employee Code',
        'Employee Name',
        'Department',
        'Basic Salary',
        'Allowances',
        'Bonus',
        'Overtime',
        'Gross Pay',
        'Tax Deduction',
        'Benefit Deduction',
        'Other Deduction',
        'Total Deductions',
        'Net Pay',
      ],
      filtered.map((s) => [
        s.payPeriodLabel,
        s.payDate,
        s.runStatus,
        s.employeeCode,
        s.employeeName,
        s.department,
        s.basicSalary.toFixed(2),
        s.allowances.toFixed(2),
        s.bonus.toFixed(2),
        s.overtimePay.toFixed(2),
        s.grossPay.toFixed(2),
        s.taxDeduction.toFixed(2),
        s.benefitDeduction.toFixed(2),
        s.otherDeduction.toFixed(2),
        s.totalDeductions.toFixed(2),
        s.netPay.toFixed(2),
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Payslips</h1>
          <p className="text-sm text-slate-500 mt-1">
            {filtered.length} statements · Open any record to print or download an individual payslip
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          disabled={filtered.length === 0}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by employee, code, department, or period..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
          />
        </div>

        <select
          value={runFilter}
          onChange={(e) => setRunFilter(e.target.value)}
          aria-label="Filter by pay period"
          className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
        >
          <option value="ALL">All Pay Periods</option>
          {runs.map((r) => (
            <option key={r.id} value={String(r.id)}>
              {r.payPeriodLabel} ({r.runCode})
            </option>
          ))}
        </select>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        {loading && payslips.length === 0 ? (
          <div className="p-8 space-y-3">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="h-10 bg-slate-100 rounded animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-medium text-slate-900">No payslips match this filter</p>
            <p className="text-xs text-slate-500 mt-1">
              Create a payroll run to generate payslip statements.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/60 text-left text-xs font-medium text-slate-500">
                  <th className="py-3 pl-6 pr-3">Employee</th>
                  <th className="py-3 px-3">Pay Period</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Gross</th>
                  <th className="py-3 px-3 text-right">Deductions</th>
                  <th className="py-3 px-3 text-right">Net Pay</th>
                  <th className="py-3 pl-3 pr-6 text-right">Statement</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((slip) => {
                  const statusInfo = formatPayRunStatus(slip.runStatus);
                  return (
                    <tr
                      key={slip.id}
                      onClick={() => onViewPayslip(slip)}
                      className="hover:bg-slate-50 cursor-pointer transition-colors"
                    >
                      <td className="py-3.5 pl-6 pr-3">
                        <p className="font-medium text-slate-900">{slip.employeeName}</p>
                        <p className="text-xs text-slate-500">
                          <span className="font-mono">{slip.employeeCode}</span> · {slip.department}
                        </p>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <p className="text-slate-900">{slip.payPeriodLabel}</p>
                        <p className="text-xs text-slate-500">{formatDate(slip.payDate)}</p>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span className={`text-xs font-semibold ${statusInfo.textClass}`}>
                          {statusInfo.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {formatCurrency(slip.grossPay)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-rose-700 whitespace-nowrap">
                        {formatCurrency(slip.totalDeductions)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                        {formatCurrency(slip.netPay)}
                      </td>
                      <td className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-teal-700">
                          <FileText className="w-3.5 h-3.5" />
                          Open
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t border-slate-200 bg-slate-50/70 text-sm font-semibold text-slate-900">
                  <td colSpan={3} className="py-3 pl-6 pr-3">
                    Filtered Total ({filtered.length})
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums">
                    {formatCurrency(totals.gross)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-rose-700">
                    {formatCurrency(totals.deductions)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-teal-700">
                    {formatCurrency(totals.net)}
                  </td>
                  <td className="py-3 pl-3 pr-6" />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
