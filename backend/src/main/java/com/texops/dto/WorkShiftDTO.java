package com.texops.dto;

import jakarta.validation.constraints.NotNull;
import lombok.*;
import java.time.LocalDate;
import java.time.LocalTime;

// DTO para WorkShift
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class WorkShiftDTO {
    private Long id;
    @NotNull private Long employeeId;
    private String employeeName;
    @NotNull private LocalDate date;
    @NotNull private LocalTime startTime;
    @NotNull private LocalTime endTime;
    private Boolean isManual;
}
