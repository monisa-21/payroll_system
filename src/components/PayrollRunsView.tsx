import {useEffect, useMemo, useState} from 'react';
import {Check, ChevronDown, ChevronUp, FileText, Plus, Trash2, X} from 'lucide-react';
import {
  calculateMonthlyPayslip,
  type CreatePayrollRunPayload,
  type Employee,
  type PayrollRun,
  type PayRunStatus,
  type Payslip,
} from '../types/payroll.ts';
import {formatCurrency, formatDate, formatPayRunStatus} from '../lib/format.ts';

interface PayrollRunsViewProps {
  runs: PayrollRun[];
  employees: Employee[];
  loading: boolean;
  onCreateRun: (payload: CreatePayrollRunPayload) => Promise<void>;
  onUpdateStatus: (id: number, status: PayRunStatus) => Promise<void>;
  onDeleteRun: (id: number) => Promise<void>;
  onViewPayslip: (slip: Payslip) => void;
  selectedRunId: number | null;
  onSelectRun: (runId: number | null) => void;
  externalOpenNew: boolean;
  onConsumeOpenNew: () => void;
}

interface AdjustmentDraft {
  included: boolean;
  bonus: number;
  overtimePay: number;
  otherDeduction: number;
  notes: string;
}

function getDefaultPeriod() {
  const now = new Date();
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const year = nextMonth.getFullYear();
  const monthIdx = nextMonth.getMonth();
  const lastDay = new Date(year, monthIdx + 1, 0).getDate();
  const pad = (n: number) => String(n).padStart(2, '0');
  const label = nextMonth.toLocaleDateString('en-US', {month: 'long', year: 'numeric'});
  return {
    payPeriodLabel: label,
    periodStart: `${year}-${pad(monthIdx + 1)}-01`,
    periodEnd: `${year}-${pad(monthIdx + 1)}-${pad(lastDay)}`,
    payDate: `${year}-${pad(monthIdx + 1)}-${pad(Math.min(lastDay, 30))}`,
  };
}

export function PayrollRunsView({
  runs,
  employees,
  loading,
  onCreateRun,
  onUpdateStatus,
  onDeleteRun,
  onViewPayslip,
  selectedRunId,
  onSelectRun,
  externalOpenNew,
  onConsumeOpenNew,
}: PayrollRunsViewProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [periodMeta, setPeriodMeta] = useState(getDefaultPeriod);
  const [drafts, setDrafts] = useState<Record<number, AdjustmentDraft>>({});
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteRun, setConfirmDeleteRun] = useState<PayrollRun | null>(null);

  const activeEmployees = useMemo(
    () => employees.filter((e) => e.status === 'ACTIVE'),
    [employees]
  );

  const initNewRunDrawer = () => {
    setPeriodMeta(getDefaultPeriod());
    const initialDrafts: Record<number, AdjustmentDraft> = {};
    for (const emp of employees) {
      initialDrafts[emp.id] = {
        included: emp.status === 'ACTIVE',
        bonus: 0,
        overtimePay: 0,
        otherDeduction: 0,
        notes: 'Regular monthly payroll',
      };
    }
    setDrafts(initialDrafts);
    setFormError(null);
    setDrawerOpen(true);
  };

  useEffect(() => {
    if (externalOpenNew) {
      initNewRunDrawer();
      onConsumeOpenNew();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalOpenNew]);

  const liveTotals = useMemo(() => {
    let gross = 0;
    let deductions = 0;
    let tax = 0;
    let net = 0;
    let count = 0;
    for (const emp of employees) {
      const draft = drafts[emp.id];
      if (!draft?.included) continue;
      count += 1;
      const calc = calculateMonthlyPayslip(
        emp,
        draft.bonus,
        draft.overtimePay,
        draft.otherDeduction
      );
      gross += calc.grossPay;
      deductions += calc.totalDeductions;
      tax += calc.taxDeduction;
      net += calc.netPay;
    }
    return {count, gross, deductions, tax, net};
  }, [employees, drafts]);

  const handleSubmitRun = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const adjustments = employees
      .filter((emp) => drafts[emp.id]?.included)
      .map((emp) => ({
        employeeId: emp.id,
        bonus: Number(drafts[emp.id]?.bonus) || 0,
        overtimePay: Number(drafts[emp.id]?.overtimePay) || 0,
        otherDeduction: Number(drafts[emp.id]?.otherDeduction) || 0,
        notes: drafts[emp.id]?.notes ?? 'Regular monthly payroll',
      }));

    if (adjustments.length === 0) {
      setFormError('Include at least one employee in this payroll run.');
      return;
    }

    setSubmitting(true);
    try {
      await onCreateRun({
        ...periodMeta,
        adjustments,
      });
      setDrawerOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to create payroll run.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Payroll Runs</h1>
          <p className="text-sm text-slate-500 mt-1">
            {runs.length} pay {runs.length === 1 ? 'cycle' : 'cycles'} · Create runs, review tax totals, approve, and mark paid
          </p>
        </div>
        <button
          type="button"
          onClick={initNewRunDrawer}
          disabled={employees.length === 0}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          New Payroll Run
        </button>
      </div>

      {loading && runs.length === 0 ? (
        <div className="space-y-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-24 rounded-xl border border-slate-200 bg-white animate-pulse" />
          ))}
        </div>
      ) : runs.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-16 text-center space-y-3">
          <p className="text-sm font-medium text-slate-900">No payroll runs yet</p>
          <p className="text-xs text-slate-500">
            Start a monthly payroll cycle for your {activeEmployees.length} active employees.
          </p>
          <button
            type="button"
            onClick={initNewRunDrawer}
            className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800"
          >
            <Plus className="w-3.5 h-3.5" />
            Create First Payroll Run
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {runs.map((run) => {
            const statusInfo = formatPayRunStatus(run.status);
            const isExpanded = selectedRunId === run.id;
            return (
              <div
                key={run.id}
                className="rounded-xl border border-slate-200 bg-white overflow-hidden"
              >
                <div className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => onSelectRun(isExpanded ? null : run.id)}
                    className="flex items-start gap-3 text-left min-w-0 flex-1"
                  >
                    <span className="mt-0.5 text-slate-400">
                      {isExpanded ? (
                        <ChevronUp className="w-5 h-5" />
                      ) : (
                        <ChevronDown className="w-5 h-5" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <h2 className="text-base font-semibold text-slate-900">
                          {run.payPeriodLabel}
                        </h2>
                        <span className={`text-xs font-semibold ${statusInfo.textClass}`}>
                          {statusInfo.label}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        <span className="font-mono">{run.runCode}</span> · Pay date{' '}
                        {formatDate(run.payDate)} · {run.employeeCount} employees
                      </p>
                    </div>
                  </button>

                  <div className="flex flex-wrap items-center gap-6 lg:justify-end">
                    <div className="grid grid-cols-3 gap-5 text-right">
                      <div>
                        <p className="text-xs text-slate-500">Gross</p>
                        <p className="text-sm font-mono tabular-nums font-medium text-slate-900">
                          {formatCurrency(run.totalGrossPay)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Deductions</p>
                        <p className="text-sm font-mono tabular-nums text-rose-700">
                          {formatCurrency(run.totalDeductions)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-500">Net Pay</p>
                        <p className="text-sm font-mono tabular-nums font-bold text-slate-900">
                          {formatCurrency(run.totalNetPay)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {run.status === 'DRAFT' && (
                        <button
                          type="button"
                          onClick={() => onUpdateStatus(run.id, 'APPROVED')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100 transition-colors whitespace-nowrap"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Approve
                        </button>
                      )}
                      {run.status === 'APPROVED' && (
                        <button
                          type="button"
                          onClick={() => onUpdateStatus(run.id, 'PAID')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap"
                        >
                          Mark Paid
                        </button>
                      )}
                      {run.status !== 'PAID' && (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteRun(run)}
                          aria-label={`Delete ${run.payPeriodLabel}`}
                          className="p-1.5 text-slate-400 hover:text-rose-700 hover:bg-rose-50 rounded-md transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-slate-200 overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-slate-50/70 border-b border-slate-100 text-left text-xs font-medium text-slate-500">
                          <th className="py-2.5 pl-6 pr-3">Employee</th>
                          <th className="py-2.5 px-3 text-right">Basic</th>
                          <th className="py-2.5 px-3 text-right">Bonus / OT</th>
                          <th className="py-2.5 px-3 text-right">Gross</th>
                          <th className="py-2.5 px-3 text-right">Tax</th>
                          <th className="py-2.5 px-3 text-right">Benefits</th>
                          <th className="py-2.5 px-3 text-right">Net Pay</th>
                          <th className="py-2.5 pl-3 pr-6 text-right">Payslip</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {run.payslips.map((slip) => (
                          <tr key={slip.id} className="hover:bg-slate-50 transition-colors">
                            <td className="py-3 pl-6 pr-3">
                              <p className="font-medium text-slate-900">{slip.employeeName}</p>
                              <p className="text-xs text-slate-500">
                                <span className="font-mono">{slip.employeeCode}</span> · {slip.department}
                              </p>
                            </td>
                            <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                              {formatCurrency(slip.basicSalary)}
                            </td>
                            <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600">
                              {formatCurrency(slip.bonus + slip.overtimePay)}
                            </td>
                            <td className="py-3 px-3 text-right font-mono tabular-nums font-medium text-slate-900">
                              {formatCurrency(slip.grossPay)}
                            </td>
                            <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600">
                              {formatCurrency(slip.taxDeduction)}
                            </td>
                            <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600">
                              {formatCurrency(slip.benefitDeduction + slip.otherDeduction)}
                            </td>
                            <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-teal-700">
                              {formatCurrency(slip.netPay)}
                            </td>
                            <td className="py-3 pl-3 pr-6 text-right">
                              <button
                                type="button"
                                onClick={() => onViewPayslip(slip)}
                                className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-teal-700 transition-colors whitespace-nowrap"
                              >
                                <FileText className="w-3.5 h-3.5" />
                                View
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Create Payroll Run Modal */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          onClick={() => !submitting && setDrawerOpen(false)}
        >
          <div
            className="w-full max-w-5xl max-h-[92vh] flex flex-col bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 shrink-0">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Create Payroll Run</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Select employees and apply optional bonuses, overtime, or extra deductions
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitRun} className="flex flex-col flex-1 overflow-hidden">
              <div className="p-6 overflow-y-auto space-y-6 flex-1">
                {formError && (
                  <div className="p-3 text-sm text-rose-800 bg-rose-50 border border-rose-200 rounded-lg">
                    {formError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Pay Period Label
                    </label>
                    <input
                      required
                      value={periodMeta.payPeriodLabel}
                      onChange={(e) =>
                        setPeriodMeta({...periodMeta, payPeriodLabel: e.target.value})
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Period Start
                    </label>
                    <input
                      required
                      type="date"
                      value={periodMeta.periodStart}
                      onChange={(e) =>
                        setPeriodMeta({...periodMeta, periodStart: e.target.value})
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Period End
                    </label>
                    <input
                      required
                      type="date"
                      value={periodMeta.periodEnd}
                      onChange={(e) =>
                        setPeriodMeta({...periodMeta, periodEnd: e.target.value})
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Pay Date
                    </label>
                    <input
                      required
                      type="date"
                      value={periodMeta.payDate}
                      onChange={(e) =>
                        setPeriodMeta({...periodMeta, payDate: e.target.value})
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
                    />
                  </div>
                </div>

                <div className="border border-slate-200 rounded-xl overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-left text-xs font-medium text-slate-500">
                        <th className="py-2.5 pl-4 pr-2 w-10">Incl.</th>
                        <th className="py-2.5 px-3">Employee</th>
                        <th className="py-2.5 px-2 text-right">Base / mo</th>
                        <th className="py-2.5 px-2 text-right">Bonus ($)</th>
                        <th className="py-2.5 px-2 text-right">Overtime ($)</th>
                        <th className="py-2.5 px-2 text-right">Other Ded. ($)</th>
                        <th className="py-2.5 pl-2 pr-4 text-right">Est. Net</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {employees.map((emp) => {
                        const draft = drafts[emp.id] ?? {
                          included: emp.status === 'ACTIVE',
                          bonus: 0,
                          overtimePay: 0,
                          otherDeduction: 0,
                          notes: '',
                        };
                        const calc = calculateMonthlyPayslip(
                          emp,
                          draft.bonus,
                          draft.overtimePay,
                          draft.otherDeduction
                        );
                        return (
                          <tr
                            key={emp.id}
                            className={draft.included ? 'bg-white' : 'bg-slate-50/70 opacity-60'}
                          >
                            <td className="py-2.5 pl-4 pr-2">
                              <input
                                type="checkbox"
                                checked={draft.included}
                                onChange={(e) =>
                                  setDrafts({
                                    ...drafts,
                                    [emp.id]: {...draft, included: e.target.checked},
                                  })
                                }
                                aria-label={`Include ${emp.firstName} ${emp.lastName}`}
                                className="w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-teal-600"
                              />
                            </td>
                            <td className="py-2.5 px-3 whitespace-nowrap">
                              <p className="font-medium text-slate-900">
                                {emp.firstName} {emp.lastName}
                              </p>
                              <p className="text-xs text-slate-500">
                                {emp.department} · Tax {emp.taxRatePercent}%
                              </p>
                            </td>
                            <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                              {formatCurrency(calc.basicSalary)}
                            </td>
                            <td className="py-2.5 px-2 text-right">
                              <input
                                type="number"
                                min="0"
                                step="50"
                                disabled={!draft.included}
                                value={draft.bonus}
                                onChange={(e) =>
                                  setDrafts({
                                    ...drafts,
                                    [emp.id]: {...draft, bonus: Number(e.target.value) || 0},
                                  })
                                }
                                className="w-24 px-2 py-1 text-right text-xs font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:border-teal-600"
                              />
                            </td>
                            <td className="py-2.5 px-2 text-right">
                              <input
                                type="number"
                                min="0"
                                step="25"
                                disabled={!draft.included}
                                value={draft.overtimePay}
                                onChange={(e) =>
                                  setDrafts({
                                    ...drafts,
                                    [emp.id]: {
                                      ...draft,
                                      overtimePay: Number(e.target.value) || 0,
                                    },
                                  })
                                }
                                className="w-24 px-2 py-1 text-right text-xs font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:border-teal-600"
                              />
                            </td>
                            <td className="py-2.5 px-2 text-right">
                              <input
                                type="number"
                                min="0"
                                step="25"
                                disabled={!draft.included}
                                value={draft.otherDeduction}
                                onChange={(e) =>
                                  setDrafts({
                                    ...drafts,
                                    [emp.id]: {
                                      ...draft,
                                      otherDeduction: Number(e.target.value) || 0,
                                    },
                                  })
                                }
                                className="w-24 px-2 py-1 text-right text-xs font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:border-teal-600"
                              />
                            </td>
                            <td className="py-2.5 pl-2 pr-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                              {formatCurrency(calc.netPay)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0">
                <div className="flex flex-wrap items-center gap-6 text-xs">
                  <div>
                    <span className="text-slate-500">Employees</span>
                    <p className="font-mono tabular-nums font-semibold text-slate-900 text-sm">
                      {liveTotals.count}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Total Gross</span>
                    <p className="font-mono tabular-nums font-semibold text-slate-900 text-sm">
                      {formatCurrency(liveTotals.gross)}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Total Tax</span>
                    <p className="font-mono tabular-nums font-semibold text-rose-700 text-sm">
                      {formatCurrency(liveTotals.tax)}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Total Net Payable</span>
                    <p className="font-mono tabular-nums font-bold text-teal-700 text-base">
                      {formatCurrency(liveTotals.net)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(false)}
                    className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || liveTotals.count === 0}
                    className="px-5 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50"
                  >
                    {submitting ? 'Generating...' : 'Generate Draft Run'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {confirmDeleteRun && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setConfirmDeleteRun(null)}
        >
          <div
            className="w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-base font-semibold text-slate-900">Delete Payroll Run?</h2>
            <p className="text-sm text-slate-600">
              Delete <span className="font-semibold text-slate-900">{confirmDeleteRun.payPeriodLabel}</span>{' '}
              ({confirmDeleteRun.runCode}) and its {confirmDeleteRun.employeeCount} draft payslips?
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteRun(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const id = confirmDeleteRun.id;
                  setConfirmDeleteRun(null);
                  await onDeleteRun(id);
                }}
                className="px-4 py-2 text-sm font-medium text-white bg-rose-700 rounded-lg hover:bg-rose-800"
              >
                Delete Run
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
