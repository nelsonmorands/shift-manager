package com.texops.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.*;
import java.time.LocalTime;

// DTO para ShiftTemplate
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ShiftTemplateDTO {
    private Long id;
    @NotBlank(message = "Shift name is required")
    @Size(max = 50, message = "Shift name must not exceed 50 characters")
    private String shiftName;
    @NotNull(message = "Start time is required")  private LocalTime defaultStartTime;
    @NotNull(message = "End time is required")    private LocalTime defaultEndTime;
}
