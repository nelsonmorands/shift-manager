package com.texops.service;

import com.texops.dto.ScheduleAssignmentDTO;
import com.texops.model.Employee;
import com.texops.model.ScheduleAssignment;
import com.texops.model.ShiftTemplate;
import com.texops.repository.EmployeeRepository;
import com.texops.repository.ScheduleAssignmentRepository;
import com.texops.repository.ShiftTemplateRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.stream.Collectors;

// Servicio para la gestión de asignaciones de horario, con métodos para CRUD y validaciones de superposicion de turnos.
@Service
@RequiredArgsConstructor
@Transactional
public class ScheduleAssignmentService {

    private final ScheduleAssignmentRepository assignmentRepository;
    private final EmployeeRepository employeeRepository;
    private final ShiftTemplateRepository shiftTemplateRepository;

    // Método para obtener todas las asignaciones de horario convertido a DTOs
    public List<ScheduleAssignmentDTO> findAll() {
        return assignmentRepository.findAll()
                .stream().map(this::toDTO).collect(Collectors.toList());
    }

    // Método para obtener las asignaciones de horario de un empleado específico convertido a DTOs
    public List<ScheduleAssignmentDTO> findByEmployee(Long employeeId) {
        return assignmentRepository.findByEmployeeId(employeeId)
                .stream().map(this::toDTO).collect(Collectors.toList());
    }

    // Método para obtener una asignación de horario por su ID, convertido a DTO o lanzar una excepción si no se encuentra
    public ScheduleAssignmentDTO findById(Long id) {
        return assignmentRepository.findById(id)
                .map(this::toDTO)
                .orElseThrow(() -> new RuntimeException("Assignment not found with id: " + id));
    }

    // Método para crear una nueva asignación de horario, validando que no se superponga con asignaciones existentes, y devolviendo el DTO de la asignación creada.
    public ScheduleAssignmentDTO create(ScheduleAssignmentDTO dto) {
        Employee employee = employeeRepository.findById(dto.getEmployeeId())
                .orElseThrow(() -> new RuntimeException("Employee not found with id: " + dto.getEmployeeId()));
        ShiftTemplate template = shiftTemplateRepository.findById(dto.getShiftTemplateId())
                .orElseThrow(() -> new RuntimeException("ShiftTemplate not found with id: " + dto.getShiftTemplateId()));

        checkAssignmentOverlap(dto.getEmployeeId(), template, dto.getDaysOfWeek(),
                dto.getStartDate(), dto.getEndDate(), null);

        ScheduleAssignment entity = ScheduleAssignment.builder()
                .employee(employee)
                .shiftTemplate(template)
                .daysOfWeek(dto.getDaysOfWeek())
                .startDate(dto.getStartDate())
                .endDate(dto.getEndDate())
                .build();

        return toDTO(assignmentRepository.save(entity));
    }

    // Método para actualizar una asignación de horario existente, validando que no se superponga con asignaciones existentes, y devolviendo el DTO de la asignación actualizada.
    public ScheduleAssignmentDTO update(Long id, ScheduleAssignmentDTO dto) {
        ScheduleAssignment entity = assignmentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Assignment not found with id: " + id));

        Employee employee = employeeRepository.findById(dto.getEmployeeId())
                .orElseThrow(() -> new RuntimeException("Employee not found with id: " + dto.getEmployeeId()));
        ShiftTemplate template = shiftTemplateRepository.findById(dto.getShiftTemplateId())
                .orElseThrow(() -> new RuntimeException("ShiftTemplate not found with id: " + dto.getShiftTemplateId()));

        checkAssignmentOverlap(dto.getEmployeeId(), template, dto.getDaysOfWeek(),
                dto.getStartDate(), dto.getEndDate(), id);

        entity.setEmployee(employee);
        entity.setShiftTemplate(template);
        entity.setDaysOfWeek(dto.getDaysOfWeek());
        entity.setStartDate(dto.getStartDate());
        entity.setEndDate(dto.getEndDate());

        return toDTO(assignmentRepository.save(entity));
    }

    // Método para eliminar una asignación de horario, validando que exista antes de eliminarla.
    public void delete(Long id) {
        ScheduleAssignment entity = assignmentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Assignment not found with id: " + id));
        // Clear the element collection first so Hibernate deletes assignment_days rows
        // before the parent row, avoiding FK constraint violations in SQL Server.
        entity.getDaysOfWeek().clear();
        assignmentRepository.saveAndFlush(entity);
        assignmentRepository.delete(entity);
    }

    // Método privado para convertir una entidad ScheduleAssignment a un DTO ScheduleAssignmentDTO.
    private ScheduleAssignmentDTO toDTO(ScheduleAssignment e) {
        return ScheduleAssignmentDTO.builder()
                .id(e.getId())
                .employeeId(e.getEmployee().getId())
                .employeeName(e.getEmployee().getName())
                .shiftTemplateId(e.getShiftTemplate().getId())
                .shiftName(e.getShiftTemplate().getShiftName())
                .daysOfWeek(e.getDaysOfWeek())
                .startDate(e.getStartDate())
                .endDate(e.getEndDate())
                .build();
    }

    /*
    * Método privado para verificar si la nueva o actualizada asignación de horario se superpone 
    * con alguna asignación existente para el mismo empleado que comparte al menos un día de la semana y 
    * tiene un rango de fechas superpuesto. Se permiten que se toquen los límites si termina y comienza en el mismo momento 
    * (por ejemplo, una termina a las 12:00, otra comienza a las 12:00).
    */
   // ExcludeId se usa para ignorar la propia asignación al actualizar, permitiendo que se mantenga el mismo turno sin que se detecte como superposición.
    private void checkAssignmentOverlap(Long employeeId, ShiftTemplate newTemplate,
                                         List<Integer> newDays, LocalDate startDate,
                                         LocalDate endDate, Long excludeId) {
        LocalDate effectiveEnd = endDate != null ? endDate : LocalDate.of(9999, 12, 31);
        List<ScheduleAssignment> candidates = assignmentRepository
                .findActiveInRangeForEmployee(employeeId, startDate, effectiveEnd);

        LocalTime newStart = newTemplate.getDefaultStartTime();
        LocalTime newEnd   = newTemplate.getDefaultEndTime();
        
        // Verificar cada asignación candidata para detectar superposiciones en días compartidos y rangos de fechas superpuestos.
        for (ScheduleAssignment sa : candidates) {
            if (excludeId != null && sa.getId().equals(excludeId)) continue;

            // Verificar si comparten al menos un día de la semana
            boolean sharedDay = sa.getDaysOfWeek().stream().anyMatch(newDays::contains);
            // Si no comparten ningún día, no hay superposición aunque los rangos de fechas se crucen, así que se puede seguir con la siguiente asignación.
            if (!sharedDay) continue;

            // Verificar superposición de rangos de fechas: se superponen si el inicio de uno es antes del fin del otro y el fin de uno es después del inicio del otro.
            LocalTime existStart = sa.getShiftTemplate().getDefaultStartTime();
            LocalTime existEnd   = sa.getShiftTemplate().getDefaultEndTime();
                /*
                * Esto es para permitir que se toquen los límites sin superponerse, por un lado (newStart < existEnd && newEnd > existStart) detecta superposición, 
                * mientras que newStart <= existEnd && newEnd >= existStart permite que se toquen sin superponerse.
                */
                 if (newStart.isBefore(existEnd) && newEnd.isAfter(existStart)) {
                throw new RuntimeException(String.format(
                        "La asignación se superpone con el turno existente '%s' (%s–%s) en días y período comunes",
                        sa.getShiftTemplate().getShiftName(), existStart, existEnd));
            }
        }
    }
}
