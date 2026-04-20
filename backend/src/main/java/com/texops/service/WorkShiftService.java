package com.texops.service;

import com.texops.dto.WorkShiftDTO;
import com.texops.model.Employee;
import com.texops.model.WorkShift;
import com.texops.repository.EmployeeRepository;
import com.texops.repository.WorkShiftRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.stream.Collectors;

// Servicio para la gestión de turnos de trabajo, con métodos para CRUD y validaciones de superposición de turnos.
@Service
@RequiredArgsConstructor
@Transactional
public class WorkShiftService {

    private final WorkShiftRepository workShiftRepository;
    private final EmployeeRepository employeeRepository;

    // Método para obtener los turnos de trabajo en un rango de fechas, opcionalmente filtrados por empleado, convertido a DTOs.
    public List<WorkShiftDTO> findByRange(LocalDate from, LocalDate to, Long employeeId) {
        return workShiftRepository
                .findByRangeAndOptionalEmployee(from, to, employeeId)
                .stream().map(this::toDTO).collect(Collectors.toList());
    }

    // Método para obtener un turno de trabajo por su ID, convertido a DTO o lanzar una excepción si no se encuentra.
    public WorkShiftDTO findById(Long id) {
        return workShiftRepository.findById(id)
                .map(this::toDTO)
                .orElseThrow(() -> new RuntimeException("WorkShift not found with id: " + id));
    }

    // Método para crear un nuevo turno de trabajo manual, validando que no se superponga con turnos existentes, y devolviendo el DTO del turno creado. Se marca como manual.
    // Si se establece como isManual=true, este turno tiene prioridad sobre cualquier turno automático generado para el mismo empleado y fecha, bloqueando su creación o actualización si se superponen.
    public WorkShiftDTO createManual(WorkShiftDTO dto) {
        if (dto.getEndTime() != null && dto.getStartTime() != null
                && !dto.getEndTime().isAfter(dto.getStartTime())) {
            throw new RuntimeException("End time must be after start time");
        }
        Employee employee = employeeRepository.findById(dto.getEmployeeId())
                .orElseThrow(() -> new RuntimeException("Employee not found with id: " + dto.getEmployeeId()));

        checkTimeOverlap(employee.getId(), dto.getDate(), dto.getStartTime(), dto.getEndTime(), null);

        WorkShift entity = WorkShift.builder()
                .employee(employee)
                .date(dto.getDate())
                .startTime(dto.getStartTime())
                .endTime(dto.getEndTime())
                .isManual(true)
                .build();

        return toDTO(workShiftRepository.save(entity));
    }

    // Método para actualizar un turno de trabajo existente, validando que no se superponga con turnos existentes, y devolviendo el DTO del turno actualizado. Se marca como manual.
    public WorkShiftDTO update(Long id, WorkShiftDTO dto) {
        WorkShift entity = workShiftRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("WorkShift not found with id: " + id));
        if (dto.getEndTime() != null && dto.getStartTime() != null
                && !dto.getEndTime().isAfter(dto.getStartTime())) {
            throw new RuntimeException("End time must be after start time");
        }
        checkTimeOverlap(entity.getEmployee().getId(), entity.getDate(), dto.getStartTime(), dto.getEndTime(), id);

        entity.setStartTime(dto.getStartTime());
        entity.setEndTime(dto.getEndTime());
        entity.setIsManual(true);
        return toDTO(workShiftRepository.save(entity));
    }

    // Método para eliminar un turno de trabajo, validando que exista antes de eliminarlo.
    public void delete(Long id) {
        if (!workShiftRepository.existsById(id)) {
            throw new RuntimeException("WorkShift not found with id: " + id);
        }
        workShiftRepository.deleteById(id);
    }

    // Método para convertir una entidad WorkShift a su correspondiente DTO WorkShiftDTO.
    public WorkShiftDTO toDTO(WorkShift ws) {
        return WorkShiftDTO.builder()
                .id(ws.getId())
                .employeeId(ws.getEmployee().getId())
                .employeeName(ws.getEmployee().getName())
                .date(ws.getDate())
                .startTime(ws.getStartTime())
                .endTime(ws.getEndTime())
                .isManual(ws.getIsManual())
                .build();
    }

    // Metodo auxiliar para validar que un turno manual no se superponga con otros turnos existentes del mismo empleado en la misma fecha, excluyendo un ID específico para actualizaciones.
    private void checkTimeOverlap(Long employeeId, LocalDate date, LocalTime startTime, LocalTime endTime, Long excludeId) {
        workShiftRepository.findByEmployeeIdAndDate(employeeId, date).stream()
                .filter(ws -> excludeId == null || !ws.getId().equals(excludeId))
                .filter(ws -> ws.getStartTime().isBefore(endTime) && ws.getEndTime().isAfter(startTime))
                .findFirst()
                .ifPresent(ws -> {
                    throw new RuntimeException(String.format(
                            "El turno %s–%s se superpone con un turno existente %s–%s el día %s",
                            startTime, endTime, ws.getStartTime(), ws.getEndTime(), date));
                });
    }
}
