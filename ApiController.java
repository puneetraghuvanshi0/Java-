package com.cbe.controller;

import com.cbe.model.Appraisal;
import com.cbe.model.Employee;
import com.cbe.repository.AppraisalRepository;
import com.cbe.repository.EmployeeRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class ApiController {

    @Autowired
    private EmployeeRepository employeeRepository;
    
    @Autowired
    private AppraisalRepository appraisalRepository;

    @GetMapping("/employees")
    public List<Employee> getEmployees() {
        return employeeRepository.findAll();
    }

    @PostMapping("/employees")
    public Employee addEmployee(@RequestBody Employee employee) {
        return employeeRepository.save(employee);
    }

    @GetMapping("/employees/{id}")
    public ResponseEntity<Employee> getEmployee(@PathVariable Long id) {
        return employeeRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/appraisals")
    public List<Appraisal> getAllAppraisals() {
        return appraisalRepository.findAll();
    }

    @GetMapping("/employees/{id}/appraisals")
    public List<Appraisal> getAppraisalsForEmployee(@PathVariable Long id) {
        return appraisalRepository.findByEmployeeId(id);
    }

    @PostMapping("/appraisals")
    public ResponseEntity<Appraisal> addAppraisal(@RequestBody Appraisal appraisal) {
        if (!employeeRepository.existsById(appraisal.getEmployeeId())) {
            return ResponseEntity.badRequest().build();
        }
        
        if (appraisal.getDate() == null) {
            appraisal.setDate(LocalDate.now());
        }
        
        return ResponseEntity.ok(appraisalRepository.save(appraisal));
    }
}
