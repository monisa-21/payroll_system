import {Download, Printer, X} from 'lucide-react';
import type {Payslip} from '../types/payroll.ts';
import {downloadCsv, formatCurrency, formatDate, formatPayRunStatus} from '../lib/format.ts';

interface PayslipModalProps {
  payslip: Payslip;
  onClose: () => void;
}

export function PayslipModal({payslip, onClose}: PayslipModalProps) {
  const statusInfo = formatPayRunStatus(payslip.runStatus);

  const handleExport = () => {
    downloadCsv(
      `payslip-${payslip.employeeCode}-${payslip.payDate}.csv`,
      ['Field', 'Amount (USD)'],
      [
        ['Employee', payslip.employeeName],
        ['Employee ID', payslip.employeeCode],
        ['Department', payslip.department],
        ['Pay Period', payslip.payPeriodLabel],
        ['Pay Date', payslip.payDate],
        ['Basic Salary', payslip.basicSalary.toFixed(2)],
        ['Allowances', payslip.allowances.toFixed(2)],
        ['Bonus', payslip.bonus.toFixed(2)],
        ['Overtime Pay', payslip.overtimePay.toFixed(2)],
        ['Gross Pay', payslip.grossPay.toFixed(2)],
        [`Income Tax (${payslip.taxRatePercent}%)`, (-payslip.taxDeduction).toFixed(2)],
        ['Benefits Deduction', (-payslip.benefitDeduction).toFixed(2)],
        ['Other Deductions', (-payslip.otherDeduction).toFixed(2)],
        ['Total Deductions', (-payslip.totalDeductions).toFixed(2)],
        ['Net Pay', payslip.netPay.toFixed(2)],
      ]
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payslip-modal-title"
      onClick={onClose}
    >
      <div
        className="print-surface w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="no-print flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-200">
          <div>
            <h2 id="payslip-modal-title" className="text-base font-semibold text-slate-900">
              Payslip Statement
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {payslip.payPeriodLabel} · {payslip.employeeCode}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              CSV
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              Print
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close payslip"
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-slate-200">
            <div>
              <p className="text-lg font-bold tracking-tight text-slate-900">PayLedger</p>
              <p className="text-xs text-slate-500 mt-1">Earnings & Deductions Statement</p>
            </div>
            <div className="sm:text-right text-xs text-slate-600 space-y-1">
              <p className="font-medium text-slate-900">{payslip.payPeriodLabel}</p>
              <p>Pay Date: {formatDate(payslip.payDate)}</p>
              <p>
                Status: <span className={`font-semibold ${statusInfo.textClass}`}>{statusInfo.label}</span>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pb-6 border-b border-slate-200 text-sm">
            <div className="space-y-1">
              <p className="text-xs font-medium text-slate-500">Employee</p>
              <p className="font-semibold text-slate-900">{payslip.employeeName}</p>
              <p className="text-slate-600">{payslip.jobTitle}</p>
              <p className="text-xs text-slate-500">{payslip.email}</p>
            </div>
            <div className="space-y-1 sm:text-right">
              <p className="text-xs font-medium text-slate-500">Details</p>
              <p className="text-slate-700 font-mono text-xs">{payslip.employeeCode}</p>
              <p className="text-slate-600">{payslip.department}</p>
              <p className="text-xs text-slate-500 font-mono">Account ending •••• {payslip.bankAccountLast4}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
            <div>
              <h3 className="text-xs font-semibold text-slate-500 pb-2 border-b border-slate-200">
                Earnings
              </h3>
              <dl className="mt-3 space-y-2.5 text-sm">
                <div className="flex items-center justify-between">
                  <dt className="text-slate-600">Basic Salary</dt>
                  <dd className="font-mono tabular-nums text-slate-900">{formatCurrency(payslip.basicSalary)}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-600">Allowances</dt>
                  <dd className="font-mono tabular-nums text-slate-900">{formatCurrency(payslip.allowances)}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-600">Bonus</dt>
                  <dd className="font-mono tabular-nums text-slate-900">{formatCurrency(payslip.bonus)}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-600">Overtime Pay</dt>
                  <dd className="font-mono tabular-nums text-slate-900">{formatCurrency(payslip.overtimePay)}</dd>
                </div>
                <div className="flex items-center justify-between pt-2.5 border-t border-slate-200 font-semibold">
                  <dt className="text-slate-900">Gross Pay</dt>
                  <dd className="font-mono tabular-nums text-slate-900">{formatCurrency(payslip.grossPay)}</dd>
                </div>
              </dl>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-500 pb-2 border-b border-slate-200">
                Deductions
              </h3>
              <dl className="mt-3 space-y-2.5 text-sm">
                <div className="flex items-center justify-between">
                  <dt className="text-slate-600">Income Tax ({payslip.taxRatePercent}%)</dt>
                  <dd className="font-mono tabular-nums text-slate-900">{formatCurrency(payslip.taxDeduction)}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-600">Health & Benefits</dt>
                  <dd className="font-mono tabular-nums text-slate-900">{formatCurrency(payslip.benefitDeduction)}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-600">Other Deductions</dt>
                  <dd className="font-mono tabular-nums text-slate-900">{formatCurrency(payslip.otherDeduction)}</dd>
                </div>
                <div className="flex items-center justify-between pt-2.5 border-t border-slate-200 font-semibold">
                  <dt className="text-slate-900">Total Deductions</dt>
                  <dd className="font-mono tabular-nums text-rose-700">{formatCurrency(payslip.totalDeductions)}</dd>
                </div>
              </dl>
            </div>
          </div>

          <div className="flex items-center justify-between p-4 bg-slate-50 border border-slate-200 rounded-lg">
            <div>
              <p className="text-xs font-medium text-slate-600">Net Take-Home Pay</p>
              <p className="text-xs text-slate-500 mt-0.5">{payslip.notes || 'Regular monthly payroll'}</p>
            </div>
            <p className="text-2xl font-bold font-mono tabular-nums text-slate-900">
              {formatCurrency(payslip.netPay)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
