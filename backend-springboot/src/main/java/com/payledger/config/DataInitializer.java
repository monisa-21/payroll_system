package com.payledger.config;

import com.payledger.dto.CreatePayrollRunRequest;
import com.payledger.model.Employee;
import com.payledger.model.PayrollRun;
import com.payledger.repository.EmployeeRepository;
import com.payledger.service.PayrollService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Configuration
public class DataInitializer {

    @Bean
    CommandLineRunner seedPayrollData(EmployeeRepository employeeRepository, PayrollService payrollService) {
        return args -> {
            if (employeeRepository.count() > 0) {
                return;
            }

            List<Employee> seedEmployees = List.of(
                    build("EMP-1001", "Ananya", "Krishnan", "ananya.krishnan@payledger.example",
                            "Engineering", "Staff Backend Engineer", "144000", "650", "22", "380", "4821", "2022-03-14", Employee.Status.ACTIVE),
                    build("EMP-1002", "Daniel", "Mercer", "daniel.mercer@payledger.example",
                            "Engineering", "Frontend Architect", "132000", "500", "21", "340", "7390", "2022-08-01", Employee.Status.ACTIVE),
                    build("EMP-1003", "Priya", "Subramanian", "priya.subramanian@payledger.example",
                            "Finance", "Payroll & Tax Controller", "114000", "450", "19", "310", "1904", "2021-11-08", Employee.Status.ACTIVE),
                    build("EMP-1004", "Marcus", "Bennett", "marcus.bennett@payledger.example",
                            "Design", "Product Design Lead", "118000", "400", "20", "295", "6612", "2023-02-20", Employee.Status.ACTIVE),
                    build("EMP-1005", "Elena", "Rostova", "elena.rostova@payledger.example",
                            "Operations", "Operations Manager", "98000", "350", "18", "270", "3058", "2023-05-15", Employee.Status.ACTIVE)
            );
            employeeRepository.saveAll(seedEmployees);

            PayrollRun novRun = payrollService.createPayrollRun(new CreatePayrollRunRequest(
                    "November 2026",
                    LocalDate.of(2026, 11, 1),
                    LocalDate.of(2026, 11, 30),
                    LocalDate.of(2026, 11, 27),
                    List.of()
            ));
            payrollService.updateRunStatus(novRun.getId(), PayrollRun.Status.PAID);
        };
    }

    private static Employee build(String code, String first, String last, String email,
                                  String dept, String title, String salary, String allowance,
                                  String tax, String benefit, String last4, String joinDate,
                                  Employee.Status status) {
        Employee e = new Employee();
        e.setEmployeeCode(code);
        e.setFirstName(first);
        e.setLastName(last);
        e.setEmail(email);
        e.setDepartment(dept);
        e.setJobTitle(title);
        e.setAnnualSalary(new BigDecimal(salary));
        e.setMonthlyAllowance(new BigDecimal(allowance));
        e.setTaxRatePercent(new BigDecimal(tax));
        e.setBenefitDeduction(new BigDecimal(benefit));
        e.setBankAccountLast4(last4);
        e.setJoinDate(LocalDate.parse(joinDate));
        e.setStatus(status);
        return e;
    }
}
