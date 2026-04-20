package com.texops.service;

import com.texops.dto.WorkShiftDTO;
import com.texops.model.ScheduleAssignment;
import com.texops.model.WorkShift;
import com.texops.repository.ScheduleAssignmentRepository;
import com.texops.repository.WorkShiftRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

/* 
 *  Servicio principal encargado de generar los turnos de trabajo (WorkShift) a partir de las asignaciones de horario (ScheduleAssignment) para un rango de fechas dado.
*  Este lee las reglas definidas en ScheduleAssignment y genera los registros de WorkShift para cada día del calendario en el rango indicado.
*  Reglas:
*  - Un turno que se generaría se omite si existe cualquier WorkShift manual para ese empleado y fecha que se superponga con su rango de tiempo (los turnos manuales tienen prioridad).
*  - Un WorkShift auto-generado existente con el mismo horario de inicio y fin se reutiliza (idempotencia: ejecutar la generación varias veces no duplica turnos).
*  - Se admiten múltiples turnos no superpuestos por empleado y día.
*  - Mapeo de DayOfWeek: 1=Lunes … 7=Domingo (ISO-8601).
* Si employeeId es null, se generan turnos para todos los empleados; si se proporciona un employeeId, se generan solo para ese empleado.
 */
@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class ShiftGeneratorService {

    private final ScheduleAssignmentRepository assignmentRepository;
    private final WorkShiftRepository workShiftRepository;
    private final WorkShiftService workShiftService;

    // Si employeeId es null, se generan turnos para todos los empleados; si se proporciona un employeeId, se generan solo para ese empleado.
    public List<WorkShiftDTO> generate(LocalDate fromDate, LocalDate toDate, Long employeeId) {
        List<ScheduleAssignment> assignments = employeeId != null
                ? assignmentRepository.findActiveInRangeForEmployee(employeeId, fromDate, toDate)
                : assignmentRepository.findActiveInRange(fromDate, toDate);

        List<WorkShift> results = new ArrayList<>();
        // Para cada asignación de horario, generar los turnos correspondientes en el rango de fechas indicado, respetando las reglas de prioridad y superposición.
        for (ScheduleAssignment assignment : assignments) {
            LocalDate effectiveFrom = maxDate(fromDate, assignment.getStartDate());
            LocalDate effectiveTo   = assignment.getEndDate() != null
                    ? minDate(toDate, assignment.getEndDate())
                    : toDate;

            LocalTime newStart = assignment.getShiftTemplate().getDefaultStartTime();
            LocalTime newEnd   = assignment.getShiftTemplate().getDefaultEndTime();

            LocalDate cursor = effectiveFrom;

            // Itera por cada día en el rango efectivo de la asignación, verificando si se debe generar un turno ese día según los días de la semana indicados y las reglas de superposición.
            while (!cursor.isAfter(effectiveTo)) {
                int isoDayOfWeek = cursor.getDayOfWeek().getValue(); // 1=Mon, 7=Sun

                // Verificar si la asignación aplica para el día de la semana actual
                if (assignment.getDaysOfWeek().contains(isoDayOfWeek)) {
                    final LocalDate currentDate = cursor;
                    List<WorkShift> existingShifts = workShiftRepository
                            .findByEmployeeIdAndDate(assignment.getEmployee().getId(), currentDate);

                    // Si existe cualquier turno manual que se superponga con el nuevo turno, se omite la generación para ese día, dando prioridad a los turnos manuales.
                    boolean blockedByManual = existingShifts.stream()
                            .filter(ws -> Boolean.TRUE.equals(ws.getIsManual()))
                            .anyMatch(ws -> ws.getStartTime().isBefore(newEnd) && ws.getEndTime().isAfter(newStart));

                    // Si no hay bloqueo por turnos manuales, se genera o reutiliza un turno automático para ese día.
                    if (blockedByManual) {
                        log.debug("Se omite la generación de turno para {} el {} debido a un turno manual existente que se superpone.",
                                assignment.getEmployee().getName(), currentDate);
                    } else {
                        WorkShift ws = existingShifts.stream()
                                .filter(w -> Boolean.FALSE.equals(w.getIsManual()))
                                .filter(w -> w.getStartTime().equals(newStart) && w.getEndTime().equals(newEnd))
                                .findFirst()
                                .orElseGet(WorkShift::new);
                        ws.setEmployee(assignment.getEmployee());
                        ws.setDate(currentDate);
                        ws.setStartTime(newStart);
                        ws.setEndTime(newEnd);
                        ws.setIsManual(false);
                        results.add(workShiftRepository.save(ws));
                        log.debug("Generated shift for {} on {} ({}-{})",
                                assignment.getEmployee().getName(), currentDate, newStart, newEnd);
                    }
                }
                cursor = cursor.plusDays(1);
            }
        }

        log.info("Generación de turnos completada: {} turnos generados para el rango [{} - {}]",
                results.size(), fromDate, toDate);
        // Convertir los WorkShifts generados a DTOs para la respuesta.
        return results.stream().map(workShiftService::toDTO).collect(Collectors.toList());
    }

    // Metodos auxiliares para comparar fechas, usados para calcular el rango efectivo de generación considerando las fechas de inicio y fin de las asignaciones.

    private LocalDate maxDate(LocalDate a, LocalDate b) {
        return a.isAfter(b) ? a : b;
    }

    private LocalDate minDate(LocalDate a, LocalDate b) {
        return a.isBefore(b) ? a : b;
    }
}
