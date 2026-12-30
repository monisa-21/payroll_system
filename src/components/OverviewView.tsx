import {ArrowRight, Plus} from 'lucide-react';
import type {DashboardSummary} from '../types/payroll.ts';
import {formatCurrency, formatCurrencyWhole, formatDate, formatPayRunStatus} from '../lib/format.ts';

interface OverviewViewProps {
  summary: DashboardSummary | null;
  loading: boolean;
  onNavigate: (tab: 'employees' | 'payroll' | 'payslips' | 'backend') => void;
  onOpenNewEmployee: () => void;
  onOpenNewRun: () => void;
  onSelectRun: (runId: number) => void;
}

export function OverviewView({
  summary,
  loading,
  onNavigate,
  onOpenNewEmployee,
  onOpenNewRun,
  onSelectRun,
}: OverviewViewProps) {
  if (loading && !summary) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-28 rounded-xl border border-slate-200 bg-white p-5 animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 h-72 rounded-xl border border-slate-200 bg-white animate-pulse" />
          <div className="lg:col-span-7 h-72 rounded-xl border border-slate-200 bg-white animate-pulse" />
        </div>
      </div>
    );
  }

  if (!summary) {
    return null;
  }

  const maxDeptGross = Math.max(
    1,
    ...summary.departmentBreakdown.map((d) => d.monthlyGross)
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Payroll Overview
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {summary.activeEmployees} active employees ·{' '}
            {summary.lastPaidRunLabel
              ? `Last paid ${summary.lastPaidRunLabel} (${formatDate(summary.lastPaidDate ?? '')})`
              : 'No paid runs yet'}
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenNewEmployee}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add Employee
          </button>
          <button
            type="button"
            onClick={onOpenNewRun}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            Run Payroll
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Est. Monthly Gross</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {formatCurrencyWhole(summary.monthlyGrossEstimate)}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Base salary + allowances
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Est. Monthly Net</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-teal-700">
            {formatCurrencyWhole(summary.monthlyNetEstimate)}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Take-home pay across active staff
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Tax & Deductions / mo</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {formatCurrencyWhole(summary.monthlyDeductionsEstimate)}
          </p>
          <p className="mt-2 text-xs text-slate-500 font-mono tabular-nums">
            Tax {formatCurrencyWhole(summary.monthlyTaxEstimate)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Paid Out YTD</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {formatCurrencyWhole(summary.totalDisbursedYtd)}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            {summary.totalPaidRuns} completed {summary.totalPaidRuns === 1 ? 'run' : 'runs'} · {summary.totalEmployees} total staff
          </p>
        </div>
      </div>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Department Cost</h2>
              <p className="text-xs text-slate-500 mt-0.5">Estimated monthly gross payroll</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('employees')}
              className="text-xs font-medium text-teal-700 hover:text-teal-800 inline-flex items-center gap-1 whitespace-nowrap"
            >
              Directory
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {summary.departmentBreakdown.length === 0 ? (
            <p className="py-10 text-sm text-slate-500 text-center">
              Add active employees to see department totals.
            </p>
          ) : (
            <div className="mt-5 space-y-5">
              {summary.departmentBreakdown.map((dept) => {
                const widthPct = Math.max(4, Math.round((dept.monthlyGross / maxDeptGross) * 100));
                return (
                  <div key={dept.department} className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <div className="min-w-0 truncate">
                        <span className="font-medium text-slate-900">{dept.department}</span>
                        <span className="text-xs text-slate-500 ml-2">
                          {dept.employeeCount} {dept.employeeCount === 1 ? 'person' : 'people'}
                        </span>
                      </div>
                      <span className="font-mono tabular-nums font-medium text-slate-900 shrink-0">
                        {formatCurrency(dept.monthlyGross)}
                      </span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-slate-800 rounded-full transition-all duration-300"
                        style={{width: `${widthPct}%`}}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="lg:col-span-7 rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-6 py-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Recent Payroll Runs</h2>
              <p className="text-xs text-slate-500 mt-0.5">Select a run to inspect payslips or update status</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('payroll')}
              className="text-xs font-medium text-teal-700 hover:text-teal-800 inline-flex items-center gap-1 whitespace-nowrap"
            >
              All Runs
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {summary.recentRuns.length === 0 ? (
            <div className="px-6 py-12 text-center space-y-3">
              <p className="text-sm text-slate-600">No payroll runs recorded yet.</p>
              <button
                type="button"
                onClick={onOpenNewRun}
                className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors"
              >
                Create First Run
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-left text-xs font-medium text-slate-500">
                    <th className="py-3 pl-6 pr-3">Period</th>
                    <th className="py-3 px-3">Pay Date</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">Staff</th>
                    <th className="py-3 pl-3 pr-6 text-right">Net Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {summary.recentRuns.map((run) => {
                    const statusInfo = formatPayRunStatus(run.status);
                    return (
                      <tr
                        key={run.id}
                        onClick={() => onSelectRun(run.id)}
                        className="hover:bg-slate-50 cursor-pointer transition-colors"
                      >
                        <td className="py-3.5 pl-6 pr-3">
                          <p className="font-medium text-slate-900">{run.payPeriodLabel}</p>
                          <p className="text-xs font-mono text-slate-500">{run.runCode}</p>
                        </td>
                        <td className="py-3.5 px-3 text-slate-600 whitespace-nowrap">
                          {formatDate(run.payDate)}
                        </td>
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <span className={`text-xs font-semibold ${statusInfo.textClass}`}>
                            {statusInfo.label}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-700">
                          {run.employeeCount}
                        </td>
                        <td className="py-3.5 pl-3 pr-6 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                          {formatCurrency(run.totalNetPay)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Quiet API Architecture Strip */}
      <div className="rounded-xl border border-slate-200 bg-white px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="text-sm text-slate-600">
          <span className="font-semibold text-slate-900">Java Spring Boot Backend Included.</span>{' '}
          Browse the full Maven REST project and test endpoints directly inside the workspace.
        </div>
        <button
          type="button"
          onClick={() => onNavigate('backend')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap shrink-0"
        >
          Open Spring Boot Hub
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
