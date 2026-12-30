import {useCallback, useEffect, useState} from 'react';
import {
  Code2,
  FileSpreadsheet,
  LayoutDashboard,
  Menu,
  ReceiptText,
  Users,
  X,
} from 'lucide-react';
import {api} from './lib/api.ts';
import type {
  CreatePayrollRunPayload,
  DashboardSummary,
  Employee,
  EmployeePayload,
  PayrollRun,
  PayRunStatus,
  Payslip,
} from './types/payroll.ts';
import {OverviewView} from './components/OverviewView.tsx';
import {EmployeesView} from './components/EmployeesView.tsx';
import {PayrollRunsView} from './components/PayrollRunsView.tsx';
import {PayslipsView} from './components/PayslipsView.tsx';
import {SpringBootView} from './components/SpringBootView.tsx';
import {PayslipModal} from './components/PayslipModal.tsx';

type NavTab = 'overview' | 'employees' | 'payroll' | 'payslips' | 'backend';

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  {id: 'overview', label: 'Overview', icon: LayoutDashboard},
  {id: 'employees', label: 'Employees', icon: Users},
  {id: 'payroll', label: 'Payroll Runs', icon: FileSpreadsheet},
  {id: 'payslips', label: 'Payslips', icon: ReceiptText},
  {id: 'backend', label: 'Spring Boot API', icon: Code2},
];

const BREADCRUMB_LABELS: Record<NavTab, string> = {
  overview: 'Overview',
  employees: 'Employees',
  payroll: 'Payroll Runs',
  payslips: 'Payslips',
  backend: 'Spring Boot API',
};

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [runs, setRuns] = useState<PayrollRun[]>([]);
  const [payslips, setPayslips] = useState<Payslip[]>([]);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [toast, setToast] = useState<{message: string; tone: 'success' | 'error'} | null>(null);

  const [selectedRunId, setSelectedRunId] = useState<number | null>(null);
  const [activePayslip, setActivePayslip] = useState<Payslip | null>(null);

  const [triggerNewEmployee, setTriggerNewEmployee] = useState(false);
  const [triggerNewRun, setTriggerNewRun] = useState(false);

  const showToast = useCallback((message: string, tone: 'success' | 'error' = 'success') => {
    setToast({message, tone});
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3200);
  }, []);

  const refreshAll = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [summaryData, employeeList, runList, slipList] = await Promise.all([
        api.getDashboardSummary(),
        api.listEmployees(),
        api.listPayrollRuns(),
        api.listPayslips(),
      ]);
      setSummary(summaryData);
      setEmployees(employeeList);
      setRuns(runList);
      setPayslips(slipList);
      setSelectedRunId((prev) => prev ?? runList[0]?.id ?? null);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : 'Unable to connect to the payroll API. Verify the backend server is running.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const handleCreateEmployee = async (payload: EmployeePayload) => {
    await api.createEmployee(payload);
    await refreshAll();
    showToast(`Added ${payload.firstName} ${payload.lastName}`);
  };

  const handleUpdateEmployee = async (id: number, payload: EmployeePayload) => {
    await api.updateEmployee(id, payload);
    await refreshAll();
    showToast(`Updated ${payload.firstName} ${payload.lastName}`);
  };

  const handleDeleteEmployee = async (id: number) => {
    try {
      await api.deleteEmployee(id);
      await refreshAll();
      showToast('Employee removed from directory');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to remove employee', 'error');
    }
  };

  const handleCreateRun = async (payload: CreatePayrollRunPayload) => {
    const created = await api.createPayrollRun(payload);
    setSelectedRunId(created.id);
    await refreshAll();
    showToast(`Created draft run for ${created.payPeriodLabel}`);
  };

  const handleUpdateRunStatus = async (id: number, status: PayRunStatus) => {
    try {
      const updated = await api.updatePayrollRunStatus(id, status);
      await refreshAll();
      showToast(`${updated.payPeriodLabel} marked as ${status.toLowerCase()}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update status', 'error');
    }
  };

  const handleDeleteRun = async (id: number) => {
    try {
      await api.deletePayrollRun(id);
      setSelectedRunId((prev) => (prev === id ? null : prev));
      await refreshAll();
      showToast('Draft payroll run deleted');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete run', 'error');
    }
  };

  const navigate = (tab: NavTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  const openNewEmployeeFromAnywhere = () => {
    setActiveTab('employees');
    setTriggerNewEmployee(true);
    setMobileMenuOpen(false);
  };

  const openNewRunFromAnywhere = () => {
    setActiveTab('payroll');
    setTriggerNewRun(true);
    setMobileMenuOpen(false);
  };

  const handleSelectRunFromOverview = (runId: number) => {
    setSelectedRunId(runId);
    setActiveTab('payroll');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-60 lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 z-30">
        <div className="h-16 px-6 flex items-center border-b border-slate-200">
          <button
            type="button"
            onClick={() => navigate('overview')}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap"
          >
            PayLedger
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="px-6 py-4 border-t border-slate-200 text-xs text-slate-500">
          <p className="font-medium text-slate-700">Payroll Console</p>
          <p className="mt-0.5">React + Spring Boot REST</p>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen && (
        <div
          className="no-print fixed inset-0 z-40 lg:hidden bg-slate-900/40"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className="w-64 h-full bg-white border-r border-slate-200 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
              <span className="text-lg font-bold tracking-tight text-slate-900">PayLedger</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation"
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 lg:pl-60 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="no-print sticky top-0 z-20 h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-slate-500 truncate whitespace-nowrap">
              <span>PayLedger</span>
              <span className="mx-2 text-slate-300">/</span>
              <span className="font-medium text-slate-900">{BREADCRUMB_LABELS[activeTab]}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={openNewRunFromAnywhere}
            className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            Run Payroll
          </button>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-8 max-w-[1280px] w-full mx-auto">
          {loadError && (
            <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-sm text-rose-800">{loadError}</p>
              <button
                type="button"
                onClick={refreshAll}
                className="px-3.5 py-1.5 text-xs font-medium text-rose-900 bg-white border border-rose-200 rounded-lg hover:bg-rose-100 shrink-0"
              >
                Retry
              </button>
            </div>
          )}

          {activeTab === 'overview' && (
            <OverviewView
              summary={summary}
              loading={loading}
              onNavigate={navigate}
              onOpenNewEmployee={openNewEmployeeFromAnywhere}
              onOpenNewRun={openNewRunFromAnywhere}
              onSelectRun={handleSelectRunFromOverview}
            />
          )}

          {activeTab === 'employees' && (
            <EmployeesView
              employees={employees}
              loading={loading}
              onCreate={handleCreateEmployee}
              onUpdate={handleUpdateEmployee}
              onDelete={handleDeleteEmployee}
              externalOpenNew={triggerNewEmployee}
              onConsumeOpenNew={() => setTriggerNewEmployee(false)}
            />
          )}

          {activeTab === 'payroll' && (
            <PayrollRunsView
              runs={runs}
              employees={employees}
              loading={loading}
              onCreateRun={handleCreateRun}
              onUpdateStatus={handleUpdateRunStatus}
              onDeleteRun={handleDeleteRun}
              onViewPayslip={(slip) => setActivePayslip(slip)}
              selectedRunId={selectedRunId}
              onSelectRun={setSelectedRunId}
              externalOpenNew={triggerNewRun}
              onConsumeOpenNew={() => setTriggerNewRun(false)}
            />
          )}

          {activeTab === 'payslips' && (
            <PayslipsView
              payslips={payslips}
              runs={runs}
              loading={loading}
              onViewPayslip={(slip) => setActivePayslip(slip)}
            />
          )}

          {activeTab === 'backend' && <SpringBootView />}
        </main>
      </div>

      {/* Payslip Print Modal */}
      {activePayslip && (
        <PayslipModal payslip={activePayslip} onClose={() => setActivePayslip(null)} />
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`no-print fixed bottom-5 right-5 z-50 px-4 py-3 rounded-lg shadow-lg border text-sm font-medium transition-opacity ${
            toast.tone === 'error'
              ? 'bg-rose-900 text-white border-rose-800'
              : 'bg-slate-900 text-white border-slate-800'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
