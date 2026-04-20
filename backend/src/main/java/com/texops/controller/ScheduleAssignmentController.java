package com.texops.controller;

import com.texops.dto.ScheduleAssignmentDTO;
import com.texops.service.ScheduleAssignmentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.util.List;

// Controlador para gestionar las asignaciones de horarios, incluyendo operaciones CRUD y consultas por empleado 
@RestController
@RequestMapping("/api/schedule-assignments")
@RequiredArgsConstructor
public class ScheduleAssignmentController {

    private final ScheduleAssignmentService service;

    // Obtener todas las asignaciones de horarios
    @GetMapping
    public ResponseEntity<List<ScheduleAssignmentDTO>> getAll() {
        return ResponseEntity.ok(service.findAll());
    }

    // Obtener asignaciones de horarios por ID de empleado
    @GetMapping("/employee/{employeeId}")
    public ResponseEntity<List<ScheduleAssignmentDTO>> getByEmployee(@PathVariable Long employeeId) {
        return ResponseEntity.ok(service.findByEmployee(employeeId));
    }

    // Obtener una asignación de horario por su ID
    @GetMapping("/{id}")
    public ResponseEntity<ScheduleAssignmentDTO> getById(@PathVariable Long id) {
        return ResponseEntity.ok(service.findById(id));
    }

    // Crear una nueva asignación de horario
    @PostMapping
    public ResponseEntity<ScheduleAssignmentDTO> create(@Valid @RequestBody ScheduleAssignmentDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(dto));
    }

    // Actualizar una asignación de horario existente
    @PutMapping("/{id}")
    public ResponseEntity<ScheduleAssignmentDTO> update(@PathVariable Long id,
                                                        @Valid @RequestBody ScheduleAssignmentDTO dto) {
        return ResponseEntity.ok(service.update(id, dto));
    }

    // Eliminar una asignación de horario por su ID
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
