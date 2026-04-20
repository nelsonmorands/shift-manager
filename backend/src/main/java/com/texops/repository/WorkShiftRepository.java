package com.texops.repository;

import com.texops.model.WorkShift;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.time.LocalDate;
import java.util.List;

/**
 * Repositorio para la entidad WorkShift, con métodos personalizados para verificar 
 * la existencia de turnos por empleado, obtener turnos por empleado ordenados 
 * por fecha, obtener turnos en un rango de fechas, y buscar turnos por fecha y empleado.
 */
@Repository
public interface WorkShiftRepository extends JpaRepository<WorkShift, Long> {

    boolean existsByEmployeeId(Long employeeId);

    List<WorkShift> findByEmployeeIdOrderByDateAsc(Long employeeId);

    List<WorkShift> findByDateBetweenOrderByDateAscEmployeeAsc(LocalDate from, LocalDate to);

    List<WorkShift> findByEmployeeIdAndDate(Long employeeId, LocalDate date);

    // Busca turnos en un rango de fechas, opcionalmente filtrados por empleado, ordenados por fecha y nombre de empleado.
    @Query("""
        SELECT ws FROM WorkShift ws
        WHERE ws.date BETWEEN :from AND :to
          AND (:employeeId IS NULL OR ws.employee.id = :employeeId)
        ORDER BY ws.date, ws.employee.name
    """)
    List<WorkShift> findByRangeAndOptionalEmployee(
        @Param("from")       LocalDate from,
        @Param("to")         LocalDate to,
        @Param("employeeId") Long employeeId
    );
}
