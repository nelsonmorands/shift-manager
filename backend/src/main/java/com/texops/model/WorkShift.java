package com.texops.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import java.time.LocalDate;
import java.time.LocalTime;

/**
 * Entidad que representa un turno de trabajo asignado a un empleado en una fecha específica, 
 * con horas de inicio y fin, y un indicador de si fue creado manualmente o generado automáticamente
 */
@Entity
@Table(name = "work_shifts")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class WorkShift {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "employee_id", nullable = false)
    @NotNull(message = "Employee is required")
    private Employee employee;

    @Column(nullable = false)
    @NotNull(message = "Date is required")
    private LocalDate date;

    @Column(nullable = false)
    @NotNull(message = "Start time is required")
    private LocalTime startTime;

    @Column(nullable = false)
    @NotNull(message = "End time is required")
    private LocalTime endTime;

    /**
     * true  = created/modified manually by a user
     * false = auto-generated from ScheduleAssignment
     */
    @Column(nullable = false)
    @Builder.Default
    private Boolean isManual = false;
}
