package com.texops.service;

import com.texops.dto.ShiftTemplateDTO;
import com.texops.model.ShiftTemplate;
import com.texops.repository.ScheduleAssignmentRepository;
import com.texops.repository.ShiftTemplateRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.stream.Collectors;

// Servicio para la gestión de plantillas de turno, con métodos para CRUD y validaciones antes de eliminar una plantilla.
@Service
@RequiredArgsConstructor
@Transactional
public class ShiftTemplateService {

    private final ShiftTemplateRepository shiftTemplateRepository;
    private final ScheduleAssignmentRepository scheduleAssignmentRepository;

    // Método para obtener todas las plantillas de turno convertido a DTOs.
    public List<ShiftTemplateDTO> findAll() {
        return shiftTemplateRepository.findAll()
                .stream().map(this::toDTO).collect(Collectors.toList());
    }

    // Método para obtener una plantilla de turno por su ID, convertido a DTO o lanzar una excepción si no se encuentra.
    public ShiftTemplateDTO findById(Long id) {
        return shiftTemplateRepository.findById(id)
                .map(this::toDTO)
                .orElseThrow(() -> new RuntimeException("ShiftTemplate not found with id: " + id));
    }

    // Método para crear una nueva plantilla de turno, validando que el nombre no exista y devolviendo el DTO de la plantilla creada.
    public ShiftTemplateDTO create(ShiftTemplateDTO dto) {
        if (dto.getDefaultEndTime() != null && dto.getDefaultStartTime() != null
                && !dto.getDefaultEndTime().isAfter(dto.getDefaultStartTime())) {
            throw new RuntimeException("End time must be after start time");
        }
        if (shiftTemplateRepository.existsByShiftName(dto.getShiftName())) {
            throw new RuntimeException("Shift template '" + dto.getShiftName() + "' already exists");
        }
        ShiftTemplate entity = ShiftTemplate.builder()
                .shiftName(dto.getShiftName())
                .defaultStartTime(dto.getDefaultStartTime())
                .defaultEndTime(dto.getDefaultEndTime())
                .build();
        return toDTO(shiftTemplateRepository.save(entity));
    }

    // Método para actualizar una plantilla de turno existente, validando que el nombre no se duplique y devolviendo el DTO de la plantilla actualizada.
    public ShiftTemplateDTO update(Long id, ShiftTemplateDTO dto) {
        ShiftTemplate entity = shiftTemplateRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("ShiftTemplate not found with id: " + id));

        if (dto.getDefaultEndTime() != null && dto.getDefaultStartTime() != null
                && !dto.getDefaultEndTime().isAfter(dto.getDefaultStartTime())) {
            throw new RuntimeException("End time must be after start time");
        }
        if (!entity.getShiftName().equals(dto.getShiftName())
                && shiftTemplateRepository.existsByShiftName(dto.getShiftName())) {
            throw new RuntimeException("Shift template '" + dto.getShiftName() + "' already exists");
        }

        entity.setShiftName(dto.getShiftName());
        entity.setDefaultStartTime(dto.getDefaultStartTime());
        entity.setDefaultEndTime(dto.getDefaultEndTime());
        return toDTO(shiftTemplateRepository.save(entity));
    }

    // Método para eliminar una plantilla de turno, validando que no tenga asignaciones de horario asociadas antes de permitir la eliminación.
    public void delete(Long id) {
        ShiftTemplate template = shiftTemplateRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("ShiftTemplate not found with id: " + id));

        if (scheduleAssignmentRepository.existsByShiftTemplateId(id)) {
            throw new RuntimeException("No se puede eliminar la plantilla '" + template.getShiftName()
                    + "' porque tiene asignaciones registradas. Elimine las asignaciones primero.");
        }

        shiftTemplateRepository.delete(template);
    }

    // Método para convertir una entidad ShiftTemplate a su correspondiente DTO ShiftTemplateDTO.

    public ShiftTemplateDTO toDTO(ShiftTemplate e) {
        return ShiftTemplateDTO.builder()
                .id(e.getId())
                .shiftName(e.getShiftName())
                .defaultStartTime(e.getDefaultStartTime())
                .defaultEndTime(e.getDefaultEndTime())
                .build();
    }
}
