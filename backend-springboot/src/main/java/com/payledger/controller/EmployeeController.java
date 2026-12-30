package com.payledger.controller;

import com.payledger.model.Employee;
import com.payledger.repository.EmployeeRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Comparator;
import java.util.List;

@RestController
@RequestMapping("/api/employees")
public class EmployeeController {

    private final EmployeeRepository employeeRepository;

    public EmployeeController(EmployeeRepository employeeRepository) {
        this.employeeRepository = employeeRepository;
    }

    @GetMapping
    public List<Employee> list(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String department,
            @RequestParam(required = false) String status
    ) {
        return employeeRepository.findAll().stream()
                .filter(e -> {
                    if (search != null && !search.isBlank()) {
                        String q = search.trim().toLowerCase();
                        boolean match = (e.getFirstName() + " " + e.getLastName()).toLowerCase().contains(q)
                                || e.getEmployeeCode().toLowerCase().contains(q)
                                || e.getEmail().toLowerCase().contains(q)
                                || e.getJobTitle().toLowerCase().contains(q);
                        if (!match) return false;
                    }
                    if (department != null && !department.isBlank() && !department.equalsIgnoreCase("all")) {
                        if (!e.getDepartment().equalsIgnoreCase(department.trim())) return false;
                    }
                    if (status != null && !status.isBlank() && !status.equalsIgnoreCase("ALL")) {
                        if (!e.getStatus().name().equalsIgnoreCase(status.trim())) return false;
                    }
                    return true;
                })
                .sorted(Comparator.comparing(Employee::getEmployeeCode))
                .toList();
    }

    @GetMapping("/{id}")
    public Employee getById(@PathVariable Long id) {
        return employeeRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Employee not found"));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Employee create(@Valid @RequestBody Employee payload) {
        if (employeeRepository.existsByEmployeeCodeIgnoreCase(payload.getEmployeeCode())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Employee code \"" + payload.getEmployeeCode() + "\" already exists.");
        }
        if (employeeRepository.existsByEmailIgnoreCase(payload.getEmail())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Email \"" + payload.getEmail() + "\" is already assigned.");
        }
        payload.setId(null);
        return employeeRepository.save(payload);
    }

    @PutMapping("/{id}")
    public Employee update(@PathVariable Long id, @Valid @RequestBody Employee payload) {
        Employee existing = employeeRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Employee not found"));

        if (!existing.getEmployeeCode().equalsIgnoreCase(payload.getEmployeeCode())
                && employeeRepository.existsByEmployeeCodeIgnoreCase(payload.getEmployeeCode())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Employee code \"" + payload.getEmployeeCode() + "\" already exists.");
        }
        if (!existing.getEmail().equalsIgnoreCase(payload.getEmail())
                && employeeRepository.existsByEmailIgnoreCase(payload.getEmail())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Email \"" + payload.getEmail() + "\" is already assigned.");
        }

        payload.setId(id);
        return employeeRepository.save(payload);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        if (!employeeRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Employee not found");
        }
        employeeRepository.deleteById(id);
    }
}
