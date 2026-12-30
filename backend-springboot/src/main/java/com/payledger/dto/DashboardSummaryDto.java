package com.payledger.dto;

import com.payledger.model.PayrollRun;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public record DashboardSummaryDto(
        int totalEmployees,
        int activeEmployees,
        BigDecimal monthlyGrossEstimate,
        BigDecimal monthlyNetEstimate,
        BigDecimal monthlyTaxEstimate,
        BigDecimal monthlyDeductionsEstimate,
        int totalPaidRuns,
        BigDecimal totalDisbursedYtd,
        String lastPaidRunLabel,
        LocalDate lastPaidDate,
        List<DepartmentBreakdownDto> departmentBreakdown,
        List<RecentRunDto> recentRuns
) {
    public record DepartmentBreakdownDto(
            String department,
            int employeeCount,
            BigDecimal monthlyGross,
            BigDecimal monthlyNet
    ) {}

    public record RecentRunDto(
            Long id,
            String runCode,
            String payPeriodLabel,
            LocalDate periodStart,
            LocalDate periodEnd,
            LocalDate payDate,
            PayrollRun.Status status,
            int employeeCount,
            BigDecimal totalGrossPay,
            BigDecimal totalDeductions,
            BigDecimal totalTax,
            BigDecimal totalNetPay,
            Instant createdAt,
            Instant updatedAt
    ) {}
}
