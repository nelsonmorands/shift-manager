package com.texops.dto;

import jakarta.validation.constraints.NotNull;
import lombok.*;
import java.time.LocalDate;
import java.util.List;

// Objeto de transferencia de datos para la entidad ScheduleAssignment
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ScheduleAssignmentDTO {
    private Long id;
    @NotNull(message = "Employee is required")      private Long employeeId;
    @NotNull(message = "Shift template is required") private Long shiftTemplateId;
    private String employeeName;
    private String shiftName;
    @NotNull(message = "Days of week are required") private List<Integer> daysOfWeek;
    @NotNull(message = "Start date is required")    private LocalDate startDate;
    private LocalDate endDate;
}
