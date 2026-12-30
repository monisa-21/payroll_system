package com.payledger.controller;

import com.payledger.dto.CreatePayrollRunRequest;
import com.payledger.model.PayrollRun;
import com.payledger.model.Payslip;
import com.payledger.repository.PayrollRunRepository;
import com.payledger.service.PayrollService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class PayrollController {

    private final PayrollService payrollService;
    private final PayrollRunRepository payrollRunRepository;

    public PayrollController(PayrollService payrollService, PayrollRunRepository payrollRunRepository) {
        this.payrollService = payrollService;
        this.payrollRunRepository = payrollRunRepository;
    }

    @GetMapping("/payroll-runs")
    public List<PayrollRun> listRuns() {
        return payrollRunRepository.findAllByOrderByPayDateDesc();
    }

    @GetMapping("/payroll-runs/{id}")
    public PayrollRun getRun(@PathVariable Long id) {
        return payrollRunRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Payroll run not found"));
    }

    @PostMapping("/payroll-runs")
    @ResponseStatus(HttpStatus.CREATED)
    public PayrollRun createRun(@Valid @RequestBody CreatePayrollRunRequest request) {
        return payrollService.createPayrollRun(request);
    }

    @PatchMapping("/payroll-runs/{id}/status")
    public PayrollRun updateStatus(@PathVariable Long id, @RequestBody Map<String, String> body) {
        String raw = body.getOrDefault("status", "").trim().toUpperCase();
        try {
            PayrollRun.Status status = PayrollRun.Status.valueOf(raw);
            return payrollService.updateRunStatus(id, status);
        } catch (IllegalArgumentException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Status must be DRAFT, APPROVED, or PAID.");
        }
    }

    @DeleteMapping("/payroll-runs/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteRun(@PathVariable Long id) {
        payrollService.deleteRun(id);
    }

    @GetMapping("/payslips")
    public List<Payslip> listPayslips(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Long runId
    ) {
        return payrollService.listPayslips(search, runId);
    }
}
