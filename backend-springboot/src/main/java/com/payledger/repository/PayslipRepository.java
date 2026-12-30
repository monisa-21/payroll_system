package com.payledger.repository;

import com.payledger.model.Payslip;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PayslipRepository extends JpaRepository<Payslip, Long> {
    List<Payslip> findByPayrollRunIdOrderByEmployeeCodeAsc(Long payrollRunId);
    List<Payslip> findAllByOrderByPayDateDescEmployeeCodeAsc();
}
