package com.texops.controller;

import com.texops.dto.ShiftTemplateDTO;
import com.texops.service.ShiftTemplateService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.util.List;

// Controlador para gestionar las plantillas de turnos, incluye operaciones CRUD
@RestController
@RequestMapping("/api/shift-templates")
@RequiredArgsConstructor
public class ShiftTemplateController {

    private final ShiftTemplateService service;

    // Obtener todas las plantillas de turnos
    @GetMapping
    public ResponseEntity<List<ShiftTemplateDTO>> getAll() {
        return ResponseEntity.ok(service.findAll());
    }

    // Obtener una plantilla de turno por su ID
    @GetMapping("/{id}")
    public ResponseEntity<ShiftTemplateDTO> getById(@PathVariable Long id) {
        return ResponseEntity.ok(service.findById(id));
    }

    // Crear una nueva plantilla de turno
    @PostMapping
    public ResponseEntity<ShiftTemplateDTO> create(@Valid @RequestBody ShiftTemplateDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(dto));
    }

    // Actualizar una plantilla de turno existente
    @PutMapping("/{id}")
    public ResponseEntity<ShiftTemplateDTO> update(@PathVariable Long id,
                                                   @Valid @RequestBody ShiftTemplateDTO dto) {
        return ResponseEntity.ok(service.update(id, dto));
    }

    // Eliminar una plantilla de turno por su ID
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
