package com.texops.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import java.time.LocalDate;
import java.util.List;

// Entidad que representa la asignación de un turno a un empleado, con referencias a la plantilla de turno, días de la semana y fechas de inicio y fin.
@Entity
@Table(name = "schedule_assignments")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ScheduleAssignment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "employee_id", nullable = false)
    @NotNull(message = "Employee is required")
    private Employee employee;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "shift_template_id", nullable = false)
    @NotNull(message = "Shift template is required")
    private ShiftTemplate shiftTemplate;

    /**
     * Days of week: 1=Monday, 2=Tuesday, ..., 7=Sunday
     * Stored as comma-separated string in DB: "1,2,3,4,5"
     */
    @ElementCollection
    @CollectionTable(name = "assignment_days", joinColumns = @JoinColumn(name = "assignment_id"))
    @Column(name = "day_of_week")
    private List<Integer> daysOfWeek;

    @Column(nullable = false)
    @NotNull(message = "Start date is required")
    private LocalDate startDate;

    @Column
    private LocalDate endDate;
}
