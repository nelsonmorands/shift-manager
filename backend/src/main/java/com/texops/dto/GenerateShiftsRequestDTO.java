package com.texops.dto;

import jakarta.validation.constraints.NotNull;
import lombok.*;
import java.time.LocalDate;

// Objeto de transferencia de datos para la solicitud de generación de turnos
@Getter @Setter @NoArgsConstructor @AllArgsConstructor
public class GenerateShiftsRequestDTO {
    @NotNull(message = "From date is required") private LocalDate fromDate;
    @NotNull(message = "To date is required")   private LocalDate toDate;
    private Long employeeId; // null = para todos los empleados
}
