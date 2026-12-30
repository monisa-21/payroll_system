import type {
  CreatePayrollRunPayload,
  DashboardSummary,
  Employee,
  EmployeePayload,
  PayrollRun,
  PayRunStatus,
  Payslip,
  SpringBootFileContent,
  SpringBootFileEntry,
} from '../types/payroll.ts';

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '');

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${API_BASE_URL}${path}`;
  const response = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (response.status === 204) {
    return undefined as T;
  }

  let data: unknown = null;
  const text = await response.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = {message: text};
    }
  }

  if (!response.ok) {
    const errMsg =
      data && typeof data === 'object' && 'message' in data
        ? String((data as {message: unknown}).message)
        : `Request failed (${response.status})`;
    throw new Error(errMsg);
  }

  return data as T;
}

export const api = {
  getDashboardSummary: () => request<DashboardSummary>('/api/dashboard/summary'),

  listEmployees: (params?: {search?: string; department?: string; status?: string}) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.department && params.department !== 'All') qs.set('department', params.department);
    if (params?.status && params.status !== 'ALL') qs.set('status', params.status);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<Employee[]>(`/api/employees${suffix}`);
  },

  createEmployee: (payload: EmployeePayload) =>
    request<Employee>('/api/employees', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateEmployee: (id: number, payload: EmployeePayload) =>
    request<Employee>(`/api/employees/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteEmployee: (id: number) =>
    request<void>(`/api/employees/${id}`, {
      method: 'DELETE',
    }),

  listPayrollRuns: () => request<PayrollRun[]>('/api/payroll-runs'),

  createPayrollRun: (payload: CreatePayrollRunPayload) =>
    request<PayrollRun>('/api/payroll-runs', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updatePayrollRunStatus: (id: number, status: PayRunStatus) =>
    request<PayrollRun>(`/api/payroll-runs/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({status}),
    }),

  deletePayrollRun: (id: number) =>
    request<void>(`/api/payroll-runs/${id}`, {
      method: 'DELETE',
    }),

  listPayslips: (params?: {search?: string; runId?: number | null}) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.runId) qs.set('runId', String(params.runId));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<Payslip[]>(`/api/payslips${suffix}`);
  },

  listSpringBootFiles: () => request<SpringBootFileEntry[]>('/api/springboot/files'),

  getSpringBootFile: (filePath: string) =>
    request<SpringBootFileContent>(`/api/springboot/file?path=${encodeURIComponent(filePath)}`),

  rawRequest: async (method: string, path: string, body?: string) => {
    const started = performance.now();
    const res = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: body ? {'Content-Type': 'application/json'} : undefined,
      body: body || undefined,
    });
    const elapsedMs = Math.round(performance.now() - started);
    const text = await res.text();
    let formatted = text;
    try {
      formatted = text ? JSON.stringify(JSON.parse(text), null, 2) : '(Empty response)';
    } catch {
      // Keep plain text
    }
    return {status: res.status, statusText: res.statusText, elapsedMs, body: formatted};
  },
};
