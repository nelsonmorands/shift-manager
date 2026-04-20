package com.texops.controller;

import com.texops.dto.GenerateShiftsRequestDTO;
import com.texops.dto.WorkShiftDTO;
import com.texops.service.ShiftGeneratorService;
import com.texops.service.WorkShiftService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.List;

// Controlador para gestionar los turnos de trabajo, incluyendo operaciones CRUD y generación automática basada en reglas de asignación de horarios
@RestController
@RequestMapping("/api/work-shifts")
@RequiredArgsConstructor
public class WorkShiftController {

    private final WorkShiftService workShiftService;
    private final ShiftGeneratorService shiftGeneratorService;

    
    // GET /api/work-shifts?from=2024-01-01&to=2024-01-31&employeeId=5
    // Obtener turnos de trabajo dentro de un rango de fechas, opcionalmente filtrados por empleado
    @GetMapping
    public ResponseEntity<List<WorkShiftDTO>> getByRange(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) Long employeeId) {
        return ResponseEntity.ok(workShiftService.findByRange(from, to, employeeId));
    }

    // Obtener un turno de trabajo por su ID
    @GetMapping("/{id}")
    public ResponseEntity<WorkShiftDTO> getById(@PathVariable Long id) {
        return ResponseEntity.ok(workShiftService.findById(id));
    }

    // Crear un nuevo turno de trabajo manualmente (no generado automáticamente)
    @PostMapping
    public ResponseEntity<WorkShiftDTO> createManual(@Valid @RequestBody WorkShiftDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(workShiftService.createManual(dto));
    }

    // Actualizar un turno de trabajo existente
    @PutMapping("/{id}")
    public ResponseEntity<WorkShiftDTO> update(@PathVariable Long id,
                                               @Valid @RequestBody WorkShiftDTO dto) {
        return ResponseEntity.ok(workShiftService.update(id, dto));
    }

    // Eliminar un turno de trabajo por su ID
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        workShiftService.delete(id);
        return ResponseEntity.noContent().build();
    }

    // POST /api/work-shifts/generate
    // Generar turnos de trabajo automáticamente basados en las reglas de asignación de horarios para un rango de fechas y un empleado específico
    @PostMapping("/generate")
    public ResponseEntity<List<WorkShiftDTO>> generate(
            @Valid @RequestBody GenerateShiftsRequestDTO request) {
        List<WorkShiftDTO> generated = shiftGeneratorService.generate(
                request.getFromDate(), request.getToDate(), request.getEmployeeId());
        return ResponseEntity.ok(generated);
    }
}
