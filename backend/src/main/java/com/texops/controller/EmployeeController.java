package com.texops.controller;

import com.texops.dto.EmployeeDTO;
import com.texops.service.EmployeeService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

// Controllador para empleados, con endpoints para CRUD y activación/desactivación
@RestController
@RequestMapping("/api/employees")
@RequiredArgsConstructor
public class EmployeeController {

    private final EmployeeService employeeService;

    // Endpoint para obtener todos los empleados
    @GetMapping
    public ResponseEntity<List<EmployeeDTO>> getAll() {
        return ResponseEntity.ok(employeeService.findAll());
    }

    // Endpoint para obtener solo los empleados activos
    @GetMapping("/active")
    public ResponseEntity<List<EmployeeDTO>> getAllActive() {
        return ResponseEntity.ok(employeeService.findAllActive());
    }

    // Endpoint para obtener un empleado por su ID
    @GetMapping("/{id}")
    public ResponseEntity<EmployeeDTO> getById(@PathVariable Long id) {
        return ResponseEntity.ok(employeeService.findById(id));
    }

    // Endpoint para crear un nuevo empleado
    @PostMapping
    public ResponseEntity<EmployeeDTO> create(@Valid @RequestBody EmployeeDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(employeeService.create(dto));
    }

    // Endpoint para actualizar un empleado existente
    @PutMapping("/{id}")
    public ResponseEntity<EmployeeDTO> update(@PathVariable Long id,
                                              @Valid @RequestBody EmployeeDTO dto) {
        return ResponseEntity.ok(employeeService.update(id, dto));
    }

    // Endpoint para activar/desactivar un empleado
    @PatchMapping("/{id}/toggle-active")
    public ResponseEntity<EmployeeDTO> toggleActive(@PathVariable Long id) {
        return ResponseEntity.ok(employeeService.toggleActive(id));
    }

    // Endpoint para eliminar un empleado por su ID
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        employeeService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
