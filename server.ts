import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import dotenv from 'dotenv';
import {createServer as createViteServer} from 'vite';
import {
  calculateMonthlyPayslip,
  round2,
  type CreatePayrollRunPayload,
  type DashboardSummary,
  type Employee,
  type EmployeePayload,
  type EmploymentStatus,
  type PayrollRun,
  type PayRunStatus,
  type Payslip,
  type SpringBootFileEntry,
} from './src/types/payroll.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'payroll-db.json');
const SPRINGBOOT_DIR = path.resolve(__dirname, 'backend-springboot');

const ALLOWED_STATUSES: EmploymentStatus[] = ['ACTIVE', 'ON_LEAVE', 'TERMINATED'];
const ALLOWED_RUN_STATUSES: PayRunStatus[] = ['DRAFT', 'APPROVED', 'PAID'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

interface DatabaseSchema {
  nextEmployeeId: number;
  nextRunId: number;
  nextPayslipId: number;
  employees: Employee[];
  payrollRuns: PayrollRun[];
}

function createSeedDatabase(): DatabaseSchema {
  const employees: Employee[] = [
    {
      id: 1,
      employeeCode: 'EMP-1001',
      firstName: 'Ananya',
      lastName: 'Krishnan',
      email: 'ananya.krishnan@payledger.example',
      department: 'Engineering',
      jobTitle: 'Staff Backend Engineer',
      annualSalary: 144000,
      monthlyAllowance: 650,
      taxRatePercent: 22,
      benefitDeduction: 380,
      bankAccountLast4: '4821',
      joinDate: '2022-03-14',
      status: 'ACTIVE',
    },
    {
      id: 2,
      employeeCode: 'EMP-1002',
      firstName: 'Daniel',
      lastName: 'Mercer',
      email: 'daniel.mercer@payledger.example',
      department: 'Engineering',
      jobTitle: 'Frontend Architect',
      annualSalary: 132000,
      monthlyAllowance: 500,
      taxRatePercent: 21,
      benefitDeduction: 340,
      bankAccountLast4: '7390',
      joinDate: '2022-08-01',
      status: 'ACTIVE',
    },
    {
      id: 3,
      employeeCode: 'EMP-1003',
      firstName: 'Priya',
      lastName: 'Subramanian',
      email: 'priya.subramanian@payledger.example',
      department: 'Finance',
      jobTitle: 'Payroll & Tax Controller',
      annualSalary: 114000,
      monthlyAllowance: 450,
      taxRatePercent: 19,
      benefitDeduction: 310,
      bankAccountLast4: '1904',
      joinDate: '2021-11-08',
      status: 'ACTIVE',
    },
    {
      id: 4,
      employeeCode: 'EMP-1004',
      firstName: 'Marcus',
      lastName: 'Bennett',
      email: 'marcus.bennett@payledger.example',
      department: 'Design',
      jobTitle: 'Product Design Lead',
      annualSalary: 118000,
      monthlyAllowance: 400,
      taxRatePercent: 20,
      benefitDeduction: 295,
      bankAccountLast4: '6612',
      joinDate: '2023-02-20',
      status: 'ACTIVE',
    },
    {
      id: 5,
      employeeCode: 'EMP-1005',
      firstName: 'Elena',
      lastName: 'Rostova',
      email: 'elena.rostova@payledger.example',
      department: 'Operations',
      jobTitle: 'Operations Manager',
      annualSalary: 98000,
      monthlyAllowance: 350,
      taxRatePercent: 18,
      benefitDeduction: 270,
      bankAccountLast4: '3058',
      joinDate: '2023-05-15',
      status: 'ACTIVE',
    },
    {
      id: 6,
      employeeCode: 'EMP-1006',
      firstName: 'Karthik',
      lastName: 'Nair',
      email: 'karthik.nair@payledger.example',
      department: 'Engineering',
      jobTitle: 'QA Automation Engineer',
      annualSalary: 96000,
      monthlyAllowance: 350,
      taxRatePercent: 17,
      benefitDeduction: 250,
      bankAccountLast4: '8843',
      joinDate: '2024-01-10',
      status: 'ACTIVE',
    },
    {
      id: 7,
      employeeCode: 'EMP-1007',
      firstName: 'Hannah',
      lastName: 'Okafor',
      email: 'hannah.okafor@payledger.example',
      department: 'People',
      jobTitle: 'HR Business Partner',
      annualSalary: 90000,
      monthlyAllowance: 300,
      taxRatePercent: 16,
      benefitDeduction: 240,
      bankAccountLast4: '5209',
      joinDate: '2024-04-22',
      status: 'ACTIVE',
    },
    {
      id: 8,
      employeeCode: 'EMP-1008',
      firstName: 'Tomas',
      lastName: 'Alvarez',
      email: 'tomas.alvarez@payledger.example',
      department: 'Finance',
      jobTitle: 'Financial Analyst',
      annualSalary: 84000,
      monthlyAllowance: 250,
      taxRatePercent: 15,
      benefitDeduction: 220,
      bankAccountLast4: '9416',
      joinDate: '2024-09-02',
      status: 'ON_LEAVE',
    },
  ];

  let nextPayslipId = 1;

  const buildRun = (
    id: number,
    runCode: string,
    payPeriodLabel: string,
    periodStart: string,
    periodEnd: string,
    payDate: string,
    status: PayRunStatus,
    bonusesByEmp: Record<number, {bonus?: number; overtimePay?: number; otherDeduction?: number; notes?: string}>
  ): PayrollRun => {
    const activeForRun = employees.filter((e) => e.status === 'ACTIVE');
    const payslips: Payslip[] = activeForRun.map((emp) => {
      const adj = bonusesByEmp[emp.id] ?? {};
      const calc = calculateMonthlyPayslip(
        emp,
        adj.bonus ?? 0,
        adj.overtimePay ?? 0,
        adj.otherDeduction ?? 0
      );
      return {
        id: nextPayslipId++,
        payrollRunId: id,
        payPeriodLabel,
        payDate,
        runStatus: status,
        employeeId: emp.id,
        employeeCode: emp.employeeCode,
        employeeName: `${emp.firstName} ${emp.lastName}`,
        email: emp.email,
        department: emp.department,
        jobTitle: emp.jobTitle,
        bankAccountLast4: emp.bankAccountLast4,
        ...calc,
        notes: adj.notes ?? 'Regular monthly payroll',
      };
    });

    const totalGrossPay = round2(payslips.reduce((sum, p) => sum + p.grossPay, 0));
    const totalDeductions = round2(payslips.reduce((sum, p) => sum + p.totalDeductions, 0));
    const totalTax = round2(payslips.reduce((sum, p) => sum + p.taxDeduction, 0));
    const totalNetPay = round2(payslips.reduce((sum, p) => sum + p.netPay, 0));

    return {
      id,
      runCode,
      payPeriodLabel,
      periodStart,
      periodEnd,
      payDate,
      status,
      employeeCount: payslips.length,
      totalGrossPay,
      totalDeductions,
      totalTax,
      totalNetPay,
      createdAt: `${payDate}T09:00:00.000Z`,
      updatedAt: `${payDate}T16:30:00.000Z`,
      payslips,
    };
  };

  const octRun = buildRun(
    1,
    'PR-2026-10',
    'October 2026',
    '2026-10-01',
    '2026-10-31',
    '2026-10-30',
    'PAID',
    {
      1: {overtimePay: 420, notes: 'Release support overtime'},
      3: {bonus: 500, notes: 'Quarterly audit completion'},
    }
  );

  const novRun = buildRun(
    2,
    'PR-2026-11',
    'November 2026',
    '2026-11-01',
    '2026-11-30',
    '2026-11-27',
    'PAID',
    {
      2: {bonus: 750, notes: 'Architecture milestone bonus'},
      6: {overtimePay: 280, notes: 'Weekend regression testing'},
    }
  );

  const decRun = buildRun(
    3,
    'PR-2026-12',
    'December 2026',
    '2026-12-01',
    '2026-12-31',
    '2026-12-30',
    'APPROVED',
    {
      1: {bonus: 1200, notes: 'Year-end performance bonus'},
      2: {bonus: 1000, notes: 'Year-end performance bonus'},
      3: {bonus: 950, notes: 'Year-end close bonus'},
      4: {bonus: 850, notes: 'Year-end performance bonus'},
      5: {bonus: 700, notes: 'Year-end operations bonus'},
      6: {bonus: 650, notes: 'Year-end quality bonus'},
      7: {bonus: 600, notes: 'Year-end hiring bonus'},
    }
  );

  return {
    nextEmployeeId: 9,
    nextRunId: 4,
    nextPayslipId,
    employees,
    payrollRuns: [decRun, novRun, octRun],
  };
}

function readDb(): DatabaseSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true});
  }
  if (!fs.existsSync(DB_FILE)) {
    const seed = createSeedDatabase();
    writeDb(seed);
    return seed;
  }
  const raw = fs.readFileSync(DB_FILE, 'utf-8');
  return JSON.parse(raw) as DatabaseSchema;
}

function writeDb(db: DatabaseSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true});
  }
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
}

function validateEmployeePayload(body: unknown): {
  data?: EmployeePayload;
  errors: string[];
} {
  const errors: string[] = [];
  if (!body || typeof body !== 'object') {
    return {errors: ['Request body must be a JSON object']};
  }
  const b = body as Record<string, unknown>;

  const employeeCode = String(b.employeeCode ?? '').trim();
  const firstName = String(b.firstName ?? '').trim();
  const lastName = String(b.lastName ?? '').trim();
  const email = String(b.email ?? '').trim().toLowerCase();
  const department = String(b.department ?? '').trim();
  const jobTitle = String(b.jobTitle ?? '').trim();
  const bankAccountLast4 = String(b.bankAccountLast4 ?? '').trim().replace(/\D/g, '').slice(-4);
  const joinDate = String(b.joinDate ?? '').trim();
  const status = String(b.status ?? 'ACTIVE').trim().toUpperCase() as EmploymentStatus;

  const annualSalary = Number(b.annualSalary);
  const monthlyAllowance = Number(b.monthlyAllowance ?? 0);
  const taxRatePercent = Number(b.taxRatePercent ?? 0);
  const benefitDeduction = Number(b.benefitDeduction ?? 0);

  if (!employeeCode || employeeCode.length > 24) {
    errors.push('Employee code is required (max 24 characters).');
  }
  if (!firstName || firstName.length > 60) {
    errors.push('First name is required (max 60 characters).');
  }
  if (!lastName || lastName.length > 60) {
    errors.push('Last name is required (max 60 characters).');
  }
  if (!EMAIL_REGEX.test(email)) {
    errors.push('A valid work email address is required.');
  }
  if (!department || department.length > 60) {
    errors.push('Department is required.');
  }
  if (!jobTitle || jobTitle.length > 80) {
    errors.push('Job title is required.');
  }
  if (!Number.isFinite(annualSalary) || annualSalary <= 0 || annualSalary > 5_000_000) {
    errors.push('Annual salary must be between 1 and 5,000,000.');
  }
  if (!Number.isFinite(monthlyAllowance) || monthlyAllowance < 0 || monthlyAllowance > 100_000) {
    errors.push('Monthly allowance must be between 0 and 100,000.');
  }
  if (!Number.isFinite(taxRatePercent) || taxRatePercent < 0 || taxRatePercent > 60) {
    errors.push('Tax rate must be between 0% and 60%.');
  }
  if (!Number.isFinite(benefitDeduction) || benefitDeduction < 0 || benefitDeduction > 50_000) {
    errors.push('Benefit deduction must be between 0 and 50,000.');
  }
  if (!/^\d{4}$/.test(bankAccountLast4)) {
    errors.push('Bank account last 4 digits must be exactly 4 numbers.');
  }
  if (!DATE_REGEX.test(joinDate)) {
    errors.push('Join date must be in YYYY-MM-DD format.');
  }
  if (!ALLOWED_STATUSES.includes(status)) {
    errors.push('Status must be ACTIVE, ON_LEAVE, or TERMINATED.');
  }

  if (errors.length > 0) {
    return {errors};
  }

  return {
    errors: [],
    data: {
      employeeCode,
      firstName,
      lastName,
      email,
      department,
      jobTitle,
      annualSalary: round2(annualSalary),
      monthlyAllowance: round2(monthlyAllowance),
      taxRatePercent: round2(taxRatePercent),
      benefitDeduction: round2(benefitDeduction),
      bankAccountLast4,
      joinDate,
      status,
    },
  };
}

function listSpringBootFiles(): SpringBootFileEntry[] {
  const results: SpringBootFileEntry[] = [];
  if (!fs.existsSync(SPRINGBOOT_DIR)) {
    return results;
  }

  const walk = (dir: string) => {
    const entries = fs.readdirSync(dir, {withFileTypes: true});
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.isFile()) {
        const rel = path.relative(SPRINGBOOT_DIR, fullPath).split(path.sep).join('/');
        const stat = fs.statSync(fullPath);
        const ext = path.extname(entry.name).toLowerCase();
        let language = 'text';
        if (ext === '.java') language = 'java';
        else if (ext === '.xml') language = 'xml';
        else if (ext === '.properties') language = 'properties';
        else if (ext === '.md') language = 'markdown';

        let category = 'Configuration';
        if (rel.includes('/controller/')) category = 'Controllers';
        else if (rel.includes('/service/')) category = 'Services';
        else if (rel.includes('/model/') || rel.includes('/dto/')) category = 'Models & DTOs';
        else if (rel.includes('/repository/')) category = 'Repositories';
        else if (rel.includes('/config/')) category = 'Configuration';
        else if (entry.name.endsWith('Application.java')) category = 'Entry Point';
        else if (entry.name.endsWith('.md')) category = 'Documentation';

        results.push({
          path: rel,
          name: entry.name,
          category,
          language,
          sizeBytes: stat.size,
        });
      }
    }
  };

  walk(SPRINGBOOT_DIR);
  results.sort((a, b) => a.category.localeCompare(b.category) || a.path.localeCompare(b.path));
  return results;
}

const app = express();
app.use(express.json({limit: '1mb'}));

// Simple security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');
  next();
});

// Dashboard summary matching Spring Boot GET /api/dashboard/summary
app.get('/api/dashboard/summary', (_req, res) => {
  const db = readDb();
  const activeEmployees = db.employees.filter((e) => e.status === 'ACTIVE');

  const deptMap = new Map<string, {count: number; gross: number; net: number}>();
  let monthlyGrossEstimate = 0;
  let monthlyNetEstimate = 0;
  let monthlyTaxEstimate = 0;
  let monthlyDeductionsEstimate = 0;

  for (const emp of activeEmployees) {
    const calc = calculateMonthlyPayslip(emp);
    monthlyGrossEstimate += calc.grossPay;
    monthlyNetEstimate += calc.netPay;
    monthlyTaxEstimate += calc.taxDeduction;
    monthlyDeductionsEstimate += calc.totalDeductions;

    const existing = deptMap.get(emp.department) ?? {count: 0, gross: 0, net: 0};
    existing.count += 1;
    existing.gross = round2(existing.gross + calc.grossPay);
    existing.net = round2(existing.net + calc.netPay);
    deptMap.set(emp.department, existing);
  }

  const paidRuns = db.payrollRuns.filter((r) => r.status === 'PAID');
  const sortedPaid = [...paidRuns].sort((a, b) => b.payDate.localeCompare(a.payDate));
  const totalDisbursedYtd = round2(paidRuns.reduce((sum, r) => sum + r.totalNetPay, 0));

  const departmentBreakdown = Array.from(deptMap.entries())
    .map(([department, stats]) => ({
      department,
      employeeCount: stats.count,
      monthlyGross: stats.gross,
      monthlyNet: stats.net,
    }))
    .sort((a, b) => b.monthlyGross - a.monthlyGross);

  const recentRuns = [...db.payrollRuns]
    .sort((a, b) => b.payDate.localeCompare(a.payDate))
    .slice(0, 5)
    .map(({payslips: _payslips, ...rest}) => rest);

  const summary: DashboardSummary = {
    totalEmployees: db.employees.length,
    activeEmployees: activeEmployees.length,
    monthlyGrossEstimate: round2(monthlyGrossEstimate),
    monthlyNetEstimate: round2(monthlyNetEstimate),
    monthlyTaxEstimate: round2(monthlyTaxEstimate),
    monthlyDeductionsEstimate: round2(monthlyDeductionsEstimate),
    totalPaidRuns: paidRuns.length,
    totalDisbursedYtd,
    lastPaidRunLabel: sortedPaid[0]?.payPeriodLabel ?? null,
    lastPaidDate: sortedPaid[0]?.payDate ?? null,
    departmentBreakdown,
    recentRuns,
  };

  res.json(summary);
});

// Employees CRUD matching Spring Boot /api/employees
app.get('/api/employees', (req, res) => {
  const db = readDb();
  const search = String(req.query.search ?? '').trim().toLowerCase();
  const department = String(req.query.department ?? '').trim().toLowerCase();
  const status = String(req.query.status ?? '').trim().toUpperCase();

  let list = [...db.employees];
  if (search) {
    list = list.filter(
      (e) =>
        `${e.firstName} ${e.lastName}`.toLowerCase().includes(search) ||
        e.employeeCode.toLowerCase().includes(search) ||
        e.email.toLowerCase().includes(search) ||
        e.jobTitle.toLowerCase().includes(search) ||
        e.department.toLowerCase().includes(search)
    );
  }
  if (department && department !== 'all') {
    list = list.filter((e) => e.department.toLowerCase() === department);
  }
  if (status && status !== 'ALL') {
    list = list.filter((e) => e.status === status);
  }

  list.sort((a, b) => a.employeeCode.localeCompare(b.employeeCode));
  res.json(list);
});

app.get('/api/employees/:id', (req, res) => {
  const id = Number(req.params.id);
  const db = readDb();
  const employee = db.employees.find((e) => e.id === id);
  if (!employee) {
    res.status(404).json({message: 'Employee not found'});
    return;
  }
  res.json(employee);
});

app.post('/api/employees', (req, res) => {
  const {data, errors} = validateEmployeePayload(req.body);
  if (errors.length > 0 || !data) {
    res.status(400).json({message: errors[0], errors});
    return;
  }

  const db = readDb();
  if (db.employees.some((e) => e.employeeCode.toLowerCase() === data.employeeCode.toLowerCase())) {
    res.status(409).json({message: `Employee code "${data.employeeCode}" already exists.`});
    return;
  }
  if (db.employees.some((e) => e.email.toLowerCase() === data.email.toLowerCase())) {
    res.status(409).json({message: `Email "${data.email}" is already assigned to another employee.`});
    return;
  }

  const employee: Employee = {
    id: db.nextEmployeeId++,
    ...data,
  };
  db.employees.push(employee);
  writeDb(db);
  res.status(201).json(employee);
});

app.put('/api/employees/:id', (req, res) => {
  const id = Number(req.params.id);
  const {data, errors} = validateEmployeePayload(req.body);
  if (errors.length > 0 || !data) {
    res.status(400).json({message: errors[0], errors});
    return;
  }

  const db = readDb();
  const idx = db.employees.findIndex((e) => e.id === id);
  if (idx === -1) {
    res.status(404).json({message: 'Employee not found'});
    return;
  }
  if (
    db.employees.some(
      (e) => e.id !== id && e.employeeCode.toLowerCase() === data.employeeCode.toLowerCase()
    )
  ) {
    res.status(409).json({message: `Employee code "${data.employeeCode}" already exists.`});
    return;
  }
  if (db.employees.some((e) => e.id !== id && e.email.toLowerCase() === data.email.toLowerCase())) {
    res.status(409).json({message: `Email "${data.email}" is already assigned to another employee.`});
    return;
  }

  const updated: Employee = {
    id,
    ...data,
  };
  db.employees[idx] = updated;
  writeDb(db);
  res.json(updated);
});

app.delete('/api/employees/:id', (req, res) => {
  const id = Number(req.params.id);
  const db = readDb();
  const idx = db.employees.findIndex((e) => e.id === id);
  if (idx === -1) {
    res.status(404).json({message: 'Employee not found'});
    return;
  }
  db.employees.splice(idx, 1);
  writeDb(db);
  res.status(204).send();
});

// Payroll runs matching Spring Boot /api/payroll-runs
app.get('/api/payroll-runs', (_req, res) => {
  const db = readDb();
  const sorted = [...db.payrollRuns].sort((a, b) => b.payDate.localeCompare(a.payDate));
  res.json(sorted);
});

app.get('/api/payroll-runs/:id', (req, res) => {
  const id = Number(req.params.id);
  const db = readDb();
  const run = db.payrollRuns.find((r) => r.id === id);
  if (!run) {
    res.status(404).json({message: 'Payroll run not found'});
    return;
  }
  res.json(run);
});

app.post('/api/payroll-runs', (req, res) => {
  const body = req.body as Partial<CreatePayrollRunPayload>;
  const payPeriodLabel = String(body.payPeriodLabel ?? '').trim();
  const periodStart = String(body.periodStart ?? '').trim();
  const periodEnd = String(body.periodEnd ?? '').trim();
  const payDate = String(body.payDate ?? '').trim();
  const adjustments = Array.isArray(body.adjustments) ? body.adjustments : [];

  if (!payPeriodLabel || payPeriodLabel.length > 60) {
    res.status(400).json({message: 'Pay period label is required (e.g., January 2027).'});
    return;
  }
  if (!DATE_REGEX.test(periodStart) || !DATE_REGEX.test(periodEnd) || !DATE_REGEX.test(payDate)) {
    res.status(400).json({message: 'Valid start, end, and pay dates (YYYY-MM-DD) are required.'});
    return;
  }
  if (periodEnd < periodStart) {
    res.status(400).json({message: 'Period end date cannot be before start date.'});
    return;
  }

  const db = readDb();
  const adjMap = new Map(
    adjustments.map((a) => [
      Number(a.employeeId),
      {
        bonus: Math.max(0, Number(a.bonus) || 0),
        overtimePay: Math.max(0, Number(a.overtimePay) || 0),
        otherDeduction: Math.max(0, Number(a.otherDeduction) || 0),
        notes: String(a.notes ?? '').trim().slice(0, 200),
      },
    ])
  );

  const selectedIds = new Set(adjMap.keys());
  const employeesForRun =
    selectedIds.size > 0
      ? db.employees.filter((e) => selectedIds.has(e.id))
      : db.employees.filter((e) => e.status === 'ACTIVE');

  if (employeesForRun.length === 0) {
    res.status(400).json({message: 'Select at least one active employee to generate a payroll run.'});
    return;
  }

  const runId = db.nextRunId++;
  const runCode = `PR-${periodStart.slice(0, 7)}-${String(runId).padStart(2, '0')}`;
  const nowIso = new Date().toISOString();

  const payslips: Payslip[] = employeesForRun.map((emp) => {
    const adj = adjMap.get(emp.id) ?? {
      bonus: 0,
      overtimePay: 0,
      otherDeduction: 0,
      notes: 'Regular monthly payroll',
    };
    const calc = calculateMonthlyPayslip(emp, adj.bonus, adj.overtimePay, adj.otherDeduction);
    return {
      id: db.nextPayslipId++,
      payrollRunId: runId,
      payPeriodLabel,
      payDate,
      runStatus: 'DRAFT',
      employeeId: emp.id,
      employeeCode: emp.employeeCode,
      employeeName: `${emp.firstName} ${emp.lastName}`,
      email: emp.email,
      department: emp.department,
      jobTitle: emp.jobTitle,
      bankAccountLast4: emp.bankAccountLast4,
      ...calc,
      notes: adj.notes || 'Regular monthly payroll',
    };
  });

  const run: PayrollRun = {
    id: runId,
    runCode,
    payPeriodLabel,
    periodStart,
    periodEnd,
    payDate,
    status: 'DRAFT',
    employeeCount: payslips.length,
    totalGrossPay: round2(payslips.reduce((sum, p) => sum + p.grossPay, 0)),
    totalDeductions: round2(payslips.reduce((sum, p) => sum + p.totalDeductions, 0)),
    totalTax: round2(payslips.reduce((sum, p) => sum + p.taxDeduction, 0)),
    totalNetPay: round2(payslips.reduce((sum, p) => sum + p.netPay, 0)),
    createdAt: nowIso,
    updatedAt: nowIso,
    payslips,
  };

  db.payrollRuns.unshift(run);
  writeDb(db);
  res.status(201).json(run);
});

app.patch('/api/payroll-runs/:id/status', (req, res) => {
  const id = Number(req.params.id);
  const status = String(req.body?.status ?? '').trim().toUpperCase() as PayRunStatus;
  if (!ALLOWED_RUN_STATUSES.includes(status)) {
    res.status(400).json({message: 'Status must be DRAFT, APPROVED, or PAID.'});
    return;
  }

  const db = readDb();
  const run = db.payrollRuns.find((r) => r.id === id);
  if (!run) {
    res.status(404).json({message: 'Payroll run not found'});
    return;
  }

  run.status = status;
  run.updatedAt = new Date().toISOString();
  run.payslips = run.payslips.map((p) => ({...p, runStatus: status}));
  writeDb(db);
  res.json(run);
});

app.delete('/api/payroll-runs/:id', (req, res) => {
  const id = Number(req.params.id);
  const db = readDb();
  const idx = db.payrollRuns.findIndex((r) => r.id === id);
  if (idx === -1) {
    res.status(404).json({message: 'Payroll run not found'});
    return;
  }
  if (db.payrollRuns[idx].status === 'PAID') {
    res.status(400).json({message: 'Paid payroll runs cannot be deleted for audit integrity.'});
    return;
  }
  db.payrollRuns.splice(idx, 1);
  writeDb(db);
  res.status(204).send();
});

// Payslips listing matching Spring Boot /api/payslips
app.get('/api/payslips', (req, res) => {
  const db = readDb();
  const search = String(req.query.search ?? '').trim().toLowerCase();
  const runIdParam = req.query.runId ? Number(req.query.runId) : null;

  let payslips: Payslip[] = db.payrollRuns.flatMap((r) => r.payslips);
  if (runIdParam && Number.isFinite(runIdParam)) {
    payslips = payslips.filter((p) => p.payrollRunId === runIdParam);
  }
  if (search) {
    payslips = payslips.filter(
      (p) =>
        p.employeeName.toLowerCase().includes(search) ||
        p.employeeCode.toLowerCase().includes(search) ||
        p.payPeriodLabel.toLowerCase().includes(search) ||
        p.department.toLowerCase().includes(search)
    );
  }

  payslips.sort((a, b) => b.payDate.localeCompare(a.payDate) || a.employeeCode.localeCompare(b.employeeCode));
  res.json(payslips);
});

// Safe read-only endpoint to browse the bundled Java Spring Boot project files
app.get('/api/springboot/files', (_req, res) => {
  res.json(listSpringBootFiles());
});

app.get('/api/springboot/file', (req, res) => {
  const requestedPath = String(req.query.path ?? '').trim();
  const allowedFiles = listSpringBootFiles();
  const match = allowedFiles.find((f) => f.path === requestedPath);
  if (!match) {
    res.status(404).json({message: 'Requested Spring Boot source file not found'});
    return;
  }
  const resolved = path.resolve(SPRINGBOOT_DIR, match.path);
  if (!resolved.startsWith(SPRINGBOOT_DIR + path.sep)) {
    res.status(403).json({message: 'Forbidden path'});
    return;
  }
  const content = fs.readFileSync(resolved, 'utf-8');
  res.json({...match, content});
});

async function startServer() {
  // Ensure database file is initialized on boot
  readDb();

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PayLedger server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
