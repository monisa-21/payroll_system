package com.payledger.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record CreatePayrollRunRequest(
        @NotBlank(message = "Pay period label is required") String payPeriodLabel,
        @NotNull(message = "Period start date is required") LocalDate periodStart,
        @NotNull(message = "Period end date is required") LocalDate periodEnd,
        @NotNull(message = "Pay date is required") LocalDate payDate,
        List<AdjustmentInput> adjustments
) {
    public record AdjustmentInput(
            @NotNull Long employeeId,
            BigDecimal bonus,
            BigDecimal overtimePay,
            BigDecimal otherDeduction,
            String notes
    ) {}
}
