import {useEffect, useMemo, useState} from 'react';
import {Download, Pencil, Plus, Search, Trash2, X} from 'lucide-react';
import {
  calculateMonthlyPayslip,
  type Employee,
  type EmployeePayload,
  type EmploymentStatus,
} from '../types/payroll.ts';
import {
  DEPARTMENTS,
  downloadCsv,
  formatCurrency,
  formatDate,
  formatEmploymentStatus,
} from '../lib/format.ts';

interface EmployeesViewProps {
  employees: Employee[];
  loading: boolean;
  onCreate: (payload: EmployeePayload) => Promise<void>;
  onUpdate: (id: number, payload: EmployeePayload) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
  externalOpenNew: boolean;
  onConsumeOpenNew: () => void;
}

const EMPTY_FORM: EmployeePayload = {
  employeeCode: '',
  firstName: '',
  lastName: '',
  email: '',
  department: 'Engineering',
  jobTitle: '',
  annualSalary: 90000,
  monthlyAllowance: 300,
  taxRatePercent: 18,
  benefitDeduction: 250,
  bankAccountLast4: '1234',
  joinDate: '2026-12-01',
  status: 'ACTIVE',
};

export function EmployeesView({
  employees,
  loading,
  onCreate,
  onUpdate,
  onDelete,
  externalOpenNew,
  onConsumeOpenNew,
}: EmployeesViewProps) {
  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'ALL' | EmploymentStatus>('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [form, setForm] = useState<EmployeePayload>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Employee | null>(null);

  const openNewModalWithNextCode = () => {
    const existingNums = employees
      .map((e) => Number(e.employeeCode.replace(/\D/g, '')))
      .filter((n) => Number.isFinite(n));
    const maxNum = existingNums.length ? Math.max(...existingNums) : 1000;
    setEditingEmployee(null);
    setForm({...EMPTY_FORM, employeeCode: `EMP-${maxNum + 1}`});
    setFormError(null);
    setModalOpen(true);
  };

  useEffect(() => {
    if (externalOpenNew) {
      openNewModalWithNextCode();
      onConsumeOpenNew();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalOpenNew]);

  const departmentOptions = useMemo(() => {
    const set = new Set<string>(DEPARTMENTS);
    employees.forEach((e) => set.add(e.department));
    return ['All', ...Array.from(set).sort()];
  }, [employees]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter((e) => {
      if (departmentFilter !== 'All' && e.department !== departmentFilter) return false;
      if (statusFilter !== 'ALL' && e.status !== statusFilter) return false;
      if (!q) return true;
      return (
        `${e.firstName} ${e.lastName}`.toLowerCase().includes(q) ||
        e.employeeCode.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        e.jobTitle.toLowerCase().includes(q) ||
        e.department.toLowerCase().includes(q)
      );
    });
  }, [employees, search, departmentFilter, statusFilter]);

  const previewCalc = calculateMonthlyPayslip({
    annualSalary: Number(form.annualSalary) || 0,
    monthlyAllowance: Number(form.monthlyAllowance) || 0,
    taxRatePercent: Number(form.taxRatePercent) || 0,
    benefitDeduction: Number(form.benefitDeduction) || 0,
  });

  const openNewModal = () => {
    const existingNums = employees
      .map((e) => Number(e.employeeCode.replace(/\D/g, '')))
      .filter((n) => Number.isFinite(n));
    const maxNum = existingNums.length ? Math.max(...existingNums) : 1000;
    setEditingEmployee(null);
    setForm({...EMPTY_FORM, employeeCode: `EMP-${maxNum + 1}`});
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (emp: Employee) => {
    setEditingEmployee(emp);
    setForm({
      employeeCode: emp.employeeCode,
      firstName: emp.firstName,
      lastName: emp.lastName,
      email: emp.email,
      department: emp.department,
      jobTitle: emp.jobTitle,
      annualSalary: emp.annualSalary,
      monthlyAllowance: emp.monthlyAllowance,
      taxRatePercent: emp.taxRatePercent,
      benefitDeduction: emp.benefitDeduction,
      bankAccountLast4: emp.bankAccountLast4,
      joinDate: emp.joinDate,
      status: emp.status,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      const payload: EmployeePayload = {
        ...form,
        annualSalary: Number(form.annualSalary),
        monthlyAllowance: Number(form.monthlyAllowance),
        taxRatePercent: Number(form.taxRatePercent),
        benefitDeduction: Number(form.benefitDeduction),
      };
      if (editingEmployee) {
        await onUpdate(editingEmployee.id, payload);
      } else {
        await onCreate(payload);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save employee.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportCsv = () => {
    downloadCsv(
      'payledger-employees.csv',
      [
        'Employee ID',
        'First Name',
        'Last Name',
        'Email',
        'Department',
        'Job Title',
        'Annual Salary',
        'Monthly Allowance',
        'Tax Rate %',
        'Benefit Deduction',
        'Est Monthly Net',
        'Join Date',
        'Status',
      ],
      filtered.map((e) => {
        const calc = calculateMonthlyPayslip(e);
        return [
          e.employeeCode,
          e.firstName,
          e.lastName,
          e.email,
          e.department,
          e.jobTitle,
          e.annualSalary.toFixed(2),
          e.monthlyAllowance.toFixed(2),
          e.taxRatePercent.toFixed(2),
          e.benefitDeduction.toFixed(2),
          calc.netPay.toFixed(2),
          e.joinDate,
          e.status,
        ];
      })
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Employees</h1>
          <p className="text-sm text-slate-500 mt-1">
            {employees.length} total records · Compensation, tax rates, and direct deposit details
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={openNewModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add Employee
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, code, role, or email..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            aria-label="Filter by department"
            className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
          >
            {departmentOptions.map((dept) => (
              <option key={dept} value={dept}>
                {dept === 'All' ? 'All Departments' : dept}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(['ALL', 'ACTIVE', 'ON_LEAVE', 'TERMINATED'] as const).map((st) => {
              const labels: Record<typeof st, string> = {
                ALL: 'All',
                ACTIVE: 'Active',
                ON_LEAVE: 'Leave',
                TERMINATED: 'Inactive',
              };
              const active = statusFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {labels[st]}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        {loading && employees.length === 0 ? (
          <div className="p-8 space-y-3">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="h-10 bg-slate-100 rounded animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-14 text-center space-y-3">
            <p className="text-sm font-medium text-slate-900">No matching employees found</p>
            <p className="text-xs text-slate-500">
              Adjust your search filters or add a new team member to the payroll roster.
            </p>
            <button
              type="button"
              onClick={openNewModal}
              className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Employee
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/60 text-left text-xs font-medium text-slate-500">
                  <th className="py-3 pl-6 pr-3">Employee</th>
                  <th className="py-3 px-3">Department</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Annual Salary</th>
                  <th className="py-3 px-3 text-right">Tax</th>
                  <th className="py-3 px-3 text-right">Est. Monthly Net</th>
                  <th className="py-3 pl-3 pr-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((emp) => {
                  const calc = calculateMonthlyPayslip(emp);
                  const statusInfo = formatEmploymentStatus(emp.status);
                  return (
                    <tr key={emp.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3.5 pl-6 pr-3">
                        <p className="font-medium text-slate-900">
                          {emp.firstName} {emp.lastName}
                        </p>
                        <p className="text-xs text-slate-500">
                          <span className="font-mono">{emp.employeeCode}</span> · {emp.jobTitle}
                        </p>
                      </td>
                      <td className="py-3.5 px-3 text-slate-700 whitespace-nowrap">
                        <p>{emp.department}</p>
                        <p className="text-xs text-slate-500">Joined {formatDate(emp.joinDate)}</p>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span className={`text-xs font-semibold ${statusInfo.textClass}`}>
                          {statusInfo.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {formatCurrency(emp.annualSalary)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        {emp.taxRatePercent}%
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                        {formatCurrency(calc.netPay)}
                      </td>
                      <td className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(emp)}
                            aria-label={`Edit ${emp.firstName} ${emp.lastName}`}
                            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(emp)}
                            aria-label={`Delete ${emp.firstName} ${emp.lastName}`}
                            className="p-1.5 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded-md transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          onClick={() => !submitting && setModalOpen(false)}
        >
          <div
            className="w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  {editingEmployee ? 'Edit Employee' : 'Add New Employee'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Configure salary, allowances, tax withholding, and benefits
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              {formError && (
                <div className="p-3 text-sm text-rose-800 bg-rose-50 border border-rose-200 rounded-lg">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Employee Code
                  </label>
                  <input
                    required
                    value={form.employeeCode}
                    onChange={(e) => setForm({...form, employeeCode: e.target.value})}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
                    placeholder="EMP-1009"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    First Name
                  </label>
                  <input
                    required
                    value={form.firstName}
                    onChange={(e) => setForm({...form, firstName: e.target.value})}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Last Name
                  </label>
                  <input
                    required
                    value={form.lastName}
                    onChange={(e) => setForm({...form, lastName: e.target.value})}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Work Email
                  </label>
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({...form, email: e.target.value})}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
                    placeholder="name@company.example"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Job Title
                  </label>
                  <input
                    required
                    value={form.jobTitle}
                    onChange={(e) => setForm({...form, jobTitle: e.target.value})}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
                    placeholder="Software Engineer"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Department
                  </label>
                  <select
                    value={form.department}
                    onChange={(e) => setForm({...form, department: e.target.value})}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Join Date
                  </label>
                  <input
                    required
                    type="date"
                    value={form.joinDate}
                    onChange={(e) => setForm({...form, joinDate: e.target.value})}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({...form, status: e.target.value as EmploymentStatus})}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
                  >
                    <option value="ACTIVE">Active</option>
                    <option value="ON_LEAVE">On Leave</option>
                    <option value="TERMINATED">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-5 gap-4">
                <div className="col-span-2 sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Annual Salary ($)
                  </label>
                  <input
                    required
                    type="number"
                    min="1"
                    step="100"
                    value={form.annualSalary}
                    onChange={(e) => setForm({...form, annualSalary: Number(e.target.value)})}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Allowance / mo
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="10"
                    value={form.monthlyAllowance}
                    onChange={(e) => setForm({...form, monthlyAllowance: Number(e.target.value)})}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Tax Rate (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="60"
                    step="0.5"
                    value={form.taxRatePercent}
                    onChange={(e) => setForm({...form, taxRatePercent: Number(e.target.value)})}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Benefits / mo
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="10"
                    value={form.benefitDeduction}
                    onChange={(e) => setForm({...form, benefitDeduction: Number(e.target.value)})}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Bank Last 4 Digits
                  </label>
                  <input
                    required
                    maxLength={4}
                    pattern="\d{4}"
                    value={form.bankAccountLast4}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        bankAccountLast4: e.target.value.replace(/\D/g, '').slice(0, 4),
                      })
                    }
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600"
                    placeholder="4821"
                  />
                </div>
                <div className="sm:col-span-2 flex items-center justify-between px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="text-xs text-slate-600">
                    <span className="block font-medium text-slate-900">Monthly Pay Preview</span>
                    <span>
                      Gross {formatCurrency(previewCalc.grossPay)} − Deductions{' '}
                      {formatCurrency(previewCalc.totalDeductions)}
                    </span>
                  </div>
                  <span className="text-lg font-bold font-mono tabular-nums text-teal-700">
                    {formatCurrency(previewCalc.netPay)}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors"
                >
                  {submitting
                    ? 'Saving...'
                    : editingEmployee
                      ? 'Save Changes'
                      : 'Create Employee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setConfirmDelete(null)}
        >
          <div
            className="w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-base font-semibold text-slate-900">Remove Employee?</h2>
            <p className="text-sm text-slate-600">
              Remove <span className="font-semibold text-slate-900">{confirmDelete.firstName} {confirmDelete.lastName}</span>{' '}
              ({confirmDelete.employeeCode}) from the active employee directory? Historical payslips will remain preserved.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const id = confirmDelete.id;
                  setConfirmDelete(null);
                  await onDelete(id);
                }}
                className="px-4 py-2 text-sm font-medium text-white bg-rose-700 rounded-lg hover:bg-rose-800"
              >
                Remove Employee
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
