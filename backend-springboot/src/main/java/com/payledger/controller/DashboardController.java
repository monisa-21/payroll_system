package com.payledger.controller;

import com.payledger.dto.DashboardSummaryDto;
import com.payledger.service.PayrollService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final PayrollService payrollService;

    public DashboardController(PayrollService payrollService) {
        this.payrollService = payrollService;
    }

    @GetMapping("/summary")
    public DashboardSummaryDto getSummary() {
        return payrollService.buildSummary();
    }
}
