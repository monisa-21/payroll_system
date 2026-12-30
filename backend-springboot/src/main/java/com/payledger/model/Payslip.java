package com.payledger.model;

import com.fasterxml.jackson.annotation.JsonBackReference;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "payslips")
public class Payslip {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "payroll_run_id", nullable = false)
    @JsonBackReference
    private PayrollRun payrollRun;

    private String payPeriodLabel;
    private LocalDate payDate;

    @Enumerated(EnumType.STRING)
    private PayrollRun.Status runStatus;

    private Long employeeId;
    private String employeeCode;
    private String employeeName;
    private String email;
    private String department;
    private String jobTitle;
    private String bankAccountLast4;

    @Column(precision = 12, scale = 2) private BigDecimal basicSalary;
    @Column(precision = 12, scale = 2) private BigDecimal allowances;
    @Column(precision = 12, scale = 2) private BigDecimal bonus;
    @Column(precision = 12, scale = 2) private BigDecimal overtimePay;
    @Column(precision = 12, scale = 2) private BigDecimal grossPay;
    @Column(precision = 5, scale = 2) private BigDecimal taxRatePercent;
    @Column(precision = 12, scale = 2) private BigDecimal taxDeduction;
    @Column(precision = 12, scale = 2) private BigDecimal benefitDeduction;
    @Column(precision = 12, scale = 2) private BigDecimal otherDeduction;
    @Column(precision = 12, scale = 2) private BigDecimal totalDeductions;
    @Column(precision = 12, scale = 2) private BigDecimal netPay;
    private String notes;

    @JsonProperty("payrollRunId")
    public Long getPayrollRunId() {
        return payrollRun != null ? payrollRun.getId() : null;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public PayrollRun getPayrollRun() { return payrollRun; }
    public void setPayrollRun(PayrollRun payrollRun) { this.payrollRun = payrollRun; }
    public String getPayPeriodLabel() { return payPeriodLabel; }
    public void setPayPeriodLabel(String payPeriodLabel) { this.payPeriodLabel = payPeriodLabel; }
    public LocalDate getPayDate() { return payDate; }
    public void setPayDate(LocalDate payDate) { this.payDate = payDate; }
    public PayrollRun.Status getRunStatus() { return runStatus; }
    public void setRunStatus(PayrollRun.Status runStatus) { this.runStatus = runStatus; }
    public Long getEmployeeId() { return employeeId; }
    public void setEmployeeId(Long employeeId) { this.employeeId = employeeId; }
    public String getEmployeeCode() { return employeeCode; }
    public void setEmployeeCode(String employeeCode) { this.employeeCode = employeeCode; }
    public String getEmployeeName() { return employeeName; }
    public void setEmployeeName(String employeeName) { this.employeeName = employeeName; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getDepartment() { return department; }
    public void setDepartment(String department) { this.department = department; }
    public String getJobTitle() { return jobTitle; }
    public void setJobTitle(String jobTitle) { this.jobTitle = jobTitle; }
    public String getBankAccountLast4() { return bankAccountLast4; }
    public void setBankAccountLast4(String bankAccountLast4) { this.bankAccountLast4 = bankAccountLast4; }
    public BigDecimal getBasicSalary() { return basicSalary; }
    public void setBasicSalary(BigDecimal basicSalary) { this.basicSalary = basicSalary; }
    public BigDecimal getAllowances() { return allowances; }
    public void setAllowances(BigDecimal allowances) { this.allowances = allowances; }
    public BigDecimal getBonus() { return bonus; }
    public void setBonus(BigDecimal bonus) { this.bonus = bonus; }
    public BigDecimal getOvertimePay() { return overtimePay; }
    public void setOvertimePay(BigDecimal overtimePay) { this.overtimePay = overtimePay; }
    public BigDecimal getGrossPay() { return grossPay; }
    public void setGrossPay(BigDecimal grossPay) { this.grossPay = grossPay; }
    public BigDecimal getTaxRatePercent() { return taxRatePercent; }
    public void setTaxRatePercent(BigDecimal taxRatePercent) { this.taxRatePercent = taxRatePercent; }
    public BigDecimal getTaxDeduction() { return taxDeduction; }
    public void setTaxDeduction(BigDecimal taxDeduction) { this.taxDeduction = taxDeduction; }
    public BigDecimal getBenefitDeduction() { return benefitDeduction; }
    public void setBenefitDeduction(BigDecimal benefitDeduction) { this.benefitDeduction = benefitDeduction; }
    public BigDecimal getOtherDeduction() { return otherDeduction; }
    public void setOtherDeduction(BigDecimal otherDeduction) { this.otherDeduction = otherDeduction; }
    public BigDecimal getTotalDeductions() { return totalDeductions; }
    public void setTotalDeductions(BigDecimal totalDeductions) { this.totalDeductions = totalDeductions; }
    public BigDecimal getNetPay() { return netPay; }
    public void setNetPay(BigDecimal netPay) { this.netPay = netPay; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}
