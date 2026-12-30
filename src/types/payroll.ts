export type EmploymentStatus = 'ACTIVE' | 'ON_LEAVE' | 'TERMINATED';
export type PayRunStatus = 'DRAFT' | 'APPROVED' | 'PAID';

export interface Employee {
  id: number;
  employeeCode: string;
  firstName: string;
  lastName: string;
  email: string;
  department: string;
  jobTitle: string;
  annualSalary: number;
  monthlyAllowance: number;
  taxRatePercent: number;
  benefitDeduction: number;
  bankAccountLast4: string;
  joinDate: string;
  status: EmploymentStatus;
}

export interface EmployeePayload {
  employeeCode: string;
  firstName: string;
  lastName: string;
  email: string;
  department: string;
  jobTitle: string;
  annualSalary: number;
  monthlyAllowance: number;
  taxRatePercent: number;
  benefitDeduction: number;
  bankAccountLast4: string;
  joinDate: string;
  status: EmploymentStatus;
}

export interface Payslip {
  id: number;
  payrollRunId: number;
  payPeriodLabel: string;
  payDate: string;
  runStatus: PayRunStatus;
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  email: string;
  department: string;
  jobTitle: string;
  bankAccountLast4: string;
  basicSalary: number;
  allowances: number;
  bonus: number;
  overtimePay: number;
  grossPay: number;
  taxRatePercent: number;
  taxDeduction: number;
  benefitDeduction: number;
  otherDeduction: number;
  totalDeductions: number;
  netPay: number;
  notes: string;
}

export interface PayrollRun {
  id: number;
  runCode: string;
  payPeriodLabel: string;
  periodStart: string;
  periodEnd: string;
  payDate: string;
  status: PayRunStatus;
  employeeCount: number;
  totalGrossPay: number;
  totalDeductions: number;
  totalTax: number;
  totalNetPay: number;
  createdAt: string;
  updatedAt: string;
  payslips: Payslip[];
}

export interface PayrollAdjustmentInput {
  employeeId: number;
  bonus: number;
  overtimePay: number;
  otherDeduction: number;
  notes?: string;
}

export interface CreatePayrollRunPayload {
  payPeriodLabel: string;
  periodStart: string;
  periodEnd: string;
  payDate: string;
  adjustments: PayrollAdjustmentInput[];
}

export interface DepartmentBreakdown {
  department: string;
  employeeCount: number;
  monthlyGross: number;
  monthlyNet: number;
}

export interface DashboardSummary {
  totalEmployees: number;
  activeEmployees: number;
  monthlyGrossEstimate: number;
  monthlyNetEstimate: number;
  monthlyTaxEstimate: number;
  monthlyDeductionsEstimate: number;
  totalPaidRuns: number;
  totalDisbursedYtd: number;
  lastPaidRunLabel: string | null;
  lastPaidDate: string | null;
  departmentBreakdown: DepartmentBreakdown[];
  recentRuns: Array<Omit<PayrollRun, 'payslips'>>;
}

export interface SpringBootFileEntry {
  path: string;
  name: string;
  category: string;
  language: string;
  sizeBytes: number;
}

export interface SpringBootFileContent extends SpringBootFileEntry {
  content: string;
}

export interface PayrollCalculationResult {
  basicSalary: number;
  allowances: number;
  bonus: number;
  overtimePay: number;
  grossPay: number;
  taxRatePercent: number;
  taxDeduction: number;
  benefitDeduction: number;
  otherDeduction: number;
  totalDeductions: number;
  netPay: number;
}

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function calculateMonthlyPayslip(
  employee: Pick<
    Employee,
    'annualSalary' | 'monthlyAllowance' | 'taxRatePercent' | 'benefitDeduction'
  >,
  bonus = 0,
  overtimePay = 0,
  otherDeduction = 0
): PayrollCalculationResult {
  const basicSalary = round2(employee.annualSalary / 12);
  const allowances = round2(employee.monthlyAllowance);
  const safeBonus = round2(Math.max(0, bonus));
  const safeOvertime = round2(Math.max(0, overtimePay));
  const grossPay = round2(basicSalary + allowances + safeBonus + safeOvertime);
  const taxDeduction = round2(grossPay * (employee.taxRatePercent / 100));
  const benefitDeduction = round2(employee.benefitDeduction);
  const safeOther = round2(Math.max(0, otherDeduction));
  const totalDeductions = round2(taxDeduction + benefitDeduction + safeOther);
  const netPay = round2(Math.max(0, grossPay - totalDeductions));

  return {
    basicSalary,
    allowances,
    bonus: safeBonus,
    overtimePay: safeOvertime,
    grossPay,
    taxRatePercent: employee.taxRatePercent,
    taxDeduction,
    benefitDeduction,
    otherDeduction: safeOther,
    totalDeductions,
    netPay,
  };
}
