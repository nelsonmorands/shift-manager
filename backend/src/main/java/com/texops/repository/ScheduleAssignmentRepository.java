package com.texops.repository;

import com.texops.model.ScheduleAssignment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.time.LocalDate;
import java.util.List;

/**
 * Repositorio para la entidad ScheduleAssignment, con métodos personalizados para verificar 
 * la existencia de asignaciones por empleado o plantilla, obtener asignaciones 
 * por empleado y buscar asignaciones activas en un rango de fechas.
 */
@Repository
public interface ScheduleAssignmentRepository extends JpaRepository<ScheduleAssignment, Long> {

    boolean existsByEmployeeId(Long employeeId);

    boolean existsByShiftTemplateId(Long shiftTemplateId);

    List<ScheduleAssignment> findByEmployeeId(Long employeeId);

    // Busca asignaciones activas en un rango de fechas, considerando asignaciones sin fecha de fin como activas.
    @Query("""
        SELECT sa FROM ScheduleAssignment sa
        WHERE sa.startDate <= :toDate
          AND (sa.endDate IS NULL OR sa.endDate >= :fromDate)
    """)
    List<ScheduleAssignment> findActiveInRange(
        @Param("fromDate") LocalDate fromDate,
        @Param("toDate")   LocalDate toDate
    );

    // Busca asignaciones activas en un rango de fechas para un empleado específico, considerando asignaciones sin fecha de fin como activas.
    @Query("""
        SELECT sa FROM ScheduleAssignment sa
        WHERE sa.employee.id = :employeeId
          AND sa.startDate <= :toDate
          AND (sa.endDate IS NULL OR sa.endDate >= :fromDate)
    """)
    List<ScheduleAssignment> findActiveInRangeForEmployee(
        @Param("employeeId") Long employeeId,
        @Param("fromDate")   LocalDate fromDate,
        @Param("toDate")     LocalDate toDate
    );
}
