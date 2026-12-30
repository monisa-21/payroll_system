package com.payledger.service;

import com.payledger.dto.CreatePayrollRunRequest;
import com.payledger.dto.DashboardSummaryDto;
import com.payledger.model.Employee;
import com.payledger.model.PayrollRun;
import com.payledger.model.Payslip;
import com.payledger.repository.EmployeeRepository;
import com.payledger.repository.PayrollRunRepository;
import com.payledger.repository.PayslipRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.*;

@Service
public class PayrollService {

    private static final BigDecimal TWELVE = BigDecimal.valueOf(12);
    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);

    private final EmployeeRepository employeeRepository;
    private final PayrollRunRepository payrollRunRepository;
    private final PayslipRepository payslipRepository;

    public PayrollService(EmployeeRepository employeeRepository,
                          PayrollRunRepository payrollRunRepository,
                          PayslipRepository payslipRepository) {
        this.employeeRepository = employeeRepository;
        this.payrollRunRepository = payrollRunRepository;
        this.payslipRepository = payslipRepository;
    }

    public Payslip computePayslip(Employee emp,
                                  PayrollRun run,
                                  BigDecimal bonus,
                                  BigDecimal overtimePay,
                                  BigDecimal otherDeduction,
                                  String notes) {
        BigDecimal basicMonthly = round2(emp.getAnnualSalary().divide(TWELVE, 4, RoundingMode.HALF_UP));
        BigDecimal allowances = round2(nonNeg(emp.getMonthlyAllowance()));
        BigDecimal safeBonus = round2(nonNeg(bonus));
        BigDecimal safeOvertime = round2(nonNeg(overtimePay));

        BigDecimal grossPay = round2(basicMonthly.add(allowances).add(safeBonus).add(safeOvertime));
        BigDecimal taxDeduction = round2(grossPay.multiply(emp.getTaxRatePercent()).divide(HUNDRED, 4, RoundingMode.HALF_UP));
        BigDecimal benefitDeduction = round2(nonNeg(emp.getBenefitDeduction()));
        BigDecimal safeOther = round2(nonNeg(otherDeduction));
        BigDecimal totalDeductions = round2(taxDeduction.add(benefitDeduction).add(safeOther));
        BigDecimal netPay = round2(grossPay.subtract(totalDeductions).max(BigDecimal.ZERO));

        Payslip slip = new Payslip();
        slip.setPayrollRun(run);
        slip.setPayPeriodLabel(run.getPayPeriodLabel());
        slip.setPayDate(run.getPayDate());
        slip.setRunStatus(run.getStatus());
        slip.setEmployeeId(emp.getId());
        slip.setEmployeeCode(emp.getEmployeeCode());
        slip.setEmployeeName(emp.getFirstName() + " " + emp.getLastName());
        slip.setEmail(emp.getEmail());
        slip.setDepartment(emp.getDepartment());
        slip.setJobTitle(emp.getJobTitle());
        slip.setBankAccountLast4(emp.getBankAccountLast4());
        slip.setBasicSalary(basicMonthly);
        slip.setAllowances(allowances);
        slip.setBonus(safeBonus);
        slip.setOvertimePay(safeOvertime);
        slip.setGrossPay(grossPay);
        slip.setTaxRatePercent(emp.getTaxRatePercent());
        slip.setTaxDeduction(taxDeduction);
        slip.setBenefitDeduction(benefitDeduction);
        slip.setOtherDeduction(safeOther);
        slip.setTotalDeductions(totalDeductions);
        slip.setNetPay(netPay);
        slip.setNotes(notes == null || notes.isBlank() ? "Regular monthly payroll" : notes.trim());
        return slip;
    }

    @Transactional
    public PayrollRun createPayrollRun(CreatePayrollRunRequest request) {
        if (request.periodEnd().isBefore(request.periodStart())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Period end date cannot be before start date.");
        }

        Map<Long, CreatePayrollRunRequest.AdjustmentInput> adjMap = new HashMap<>();
        if (request.adjustments() != null) {
            for (var adj : request.adjustments()) {
                adjMap.put(adj.employeeId(), adj);
            }
        }

        List<Employee> employees = adjMap.isEmpty()
                ? employeeRepository.findByStatus(Employee.Status.ACTIVE)
                : employeeRepository.findAllById(adjMap.keySet());

        if (employees.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Select at least one active employee.");
        }

        Instant now = Instant.now();
        long count = payrollRunRepository.count() + 1;
        String runCode = String.format("PR-%s-%02d", request.periodStart().toString().substring(0, 7), count);

        PayrollRun run = new PayrollRun();
        run.setRunCode(runCode);
        run.setPayPeriodLabel(request.payPeriodLabel().trim());
        run.setPeriodStart(request.periodStart());
        run.setPeriodEnd(request.periodEnd());
        run.setPayDate(request.payDate());
        run.setStatus(PayrollRun.Status.DRAFT);
        run.setCreatedAt(now);
        run.setUpdatedAt(now);

        BigDecimal totalGross = BigDecimal.ZERO;
        BigDecimal totalTax = BigDecimal.ZERO;
        BigDecimal totalDeductions = BigDecimal.ZERO;
        BigDecimal totalNet = BigDecimal.ZERO;

        List<Payslip> payslips = new ArrayList<>();
        for (Employee emp : employees) {
            var adj = adjMap.get(emp.getId());
            Payslip slip = computePayslip(
                    emp,
                    run,
                    adj != null ? adj.bonus() : BigDecimal.ZERO,
                    adj != null ? adj.overtimePay() : BigDecimal.ZERO,
                    adj != null ? adj.otherDeduction() : BigDecimal.ZERO,
                    adj != null ? adj.notes() : "Regular monthly payroll"
            );
            payslips.add(slip);
            totalGross = totalGross.add(slip.getGrossPay());
            totalTax = totalTax.add(slip.getTaxDeduction());
            totalDeductions = totalDeductions.add(slip.getTotalDeductions());
            totalNet = totalNet.add(slip.getNetPay());
        }

        run.setEmployeeCount(payslips.size());
        run.setTotalGrossPay(round2(totalGross));
        run.setTotalTax(round2(totalTax));
        run.setTotalDeductions(round2(totalDeductions));
        run.setTotalNetPay(round2(totalNet));
        run.setPayslips(payslips);

        return payrollRunRepository.save(run);
    }

    @Transactional
    public PayrollRun updateRunStatus(Long id, PayrollRun.Status status) {
        PayrollRun run = payrollRunRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Payroll run not found"));
        run.setStatus(status);
        run.setUpdatedAt(Instant.now());
        run.getPayslips().forEach(p -> p.setRunStatus(status));
        return payrollRunRepository.save(run);
    }

    @Transactional
    public void deleteRun(Long id) {
        PayrollRun run = payrollRunRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Payroll run not found"));
        if (run.getStatus() == PayrollRun.Status.PAID) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Paid payroll runs cannot be deleted.");
        }
        payrollRunRepository.delete(run);
    }

    public List<Payslip> listPayslips(String search, Long runId) {
        List<Payslip> slips = runId != null
                ? payslipRepository.findByPayrollRunIdOrderByEmployeeCodeAsc(runId)
                : payslipRepository.findAllByOrderByPayDateDescEmployeeCodeAsc();

        if (search == null || search.isBlank()) {
            return slips;
        }
        String q = search.trim().toLowerCase();
        return slips.stream().filter(p ->
                p.getEmployeeName().toLowerCase().contains(q)
                        || p.getEmployeeCode().toLowerCase().contains(q)
                        || p.getPayPeriodLabel().toLowerCase().contains(q)
                        || p.getDepartment().toLowerCase().contains(q)
        ).toList();
    }

    public DashboardSummaryDto buildSummary() {
        List<Employee> allEmployees = employeeRepository.findAll();
        List<Employee> active = allEmployees.stream()
                .filter(e -> e.getStatus() == Employee.Status.ACTIVE)
                .toList();

        BigDecimal grossEst = BigDecimal.ZERO;
        BigDecimal netEst = BigDecimal.ZERO;
        BigDecimal taxEst = BigDecimal.ZERO;
        BigDecimal dedEst = BigDecimal.ZERO;

        Map<String, BigDecimal[]> deptTotals = new HashMap<>();
        PayrollRun dummy = new PayrollRun();
        dummy.setPayPeriodLabel("Estimate");
        dummy.setStatus(PayrollRun.Status.DRAFT);

        for (Employee emp : active) {
            Payslip slip = computePayslip(emp, dummy, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, "");
            grossEst = grossEst.add(slip.getGrossPay());
            netEst = netEst.add(slip.getNetPay());
            taxEst = taxEst.add(slip.getTaxDeduction());
            dedEst = dedEst.add(slip.getTotalDeductions());

            BigDecimal[] acc = deptTotals.computeIfAbsent(emp.getDepartment(),
                    k -> new BigDecimal[]{BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO});
            acc[0] = acc[0].add(BigDecimal.ONE);
            acc[1] = acc[1].add(slip.getGrossPay());
            acc[2] = acc[2].add(slip.getNetPay());
        }

        List<DashboardSummaryDto.DepartmentBreakdownDto> breakdown = deptTotals.entrySet().stream()
                .map(e -> new DashboardSummaryDto.DepartmentBreakdownDto(
                        e.getKey(),
                        e.getValue()[0].intValue(),
                        round2(e.getValue()[1]),
                        round2(e.getValue()[2])
                ))
                .sorted(Comparator.comparing(DashboardSummaryDto.DepartmentBreakdownDto::monthlyGross).reversed())
                .toList();

        List<PayrollRun> runs = payrollRunRepository.findAllByOrderByPayDateDesc();
        List<PayrollRun> paidRuns = runs.stream().filter(r -> r.getStatus() == PayrollRun.Status.PAID).toList();
        BigDecimal ytd = round2(paidRuns.stream().map(PayrollRun::getTotalNetPay).reduce(BigDecimal.ZERO, BigDecimal::add));

        List<DashboardSummaryDto.RecentRunDto> recent = runs.stream().limit(5).map(r ->
                new DashboardSummaryDto.RecentRunDto(
                        r.getId(), r.getRunCode(), r.getPayPeriodLabel(),
                        r.getPeriodStart(), r.getPeriodEnd(), r.getPayDate(),
                        r.getStatus(), r.getEmployeeCount(), r.getTotalGrossPay(),
                        r.getTotalDeductions(), r.getTotalTax(), r.getTotalNetPay(),
                        r.getCreatedAt(), r.getUpdatedAt()
                )).toList();

        return new DashboardSummaryDto(
                allEmployees.size(),
                active.size(),
                round2(grossEst),
                round2(netEst),
                round2(taxEst),
                round2(dedEst),
                paidRuns.size(),
                ytd,
                paidRuns.isEmpty() ? null : paidRuns.getFirst().getPayPeriodLabel(),
                paidRuns.isEmpty() ? null : paidRuns.getFirst().getPayDate(),
                breakdown,
                recent
        );
    }

    private static BigDecimal nonNeg(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value.max(BigDecimal.ZERO);
    }

    private static BigDecimal round2(BigDecimal value) {
        return value.setScale(2, RoundingMode.HALF_UP);
    }
}
