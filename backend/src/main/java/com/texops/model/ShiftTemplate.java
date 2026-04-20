package com.texops.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import java.time.LocalTime;

// Entidad que representa una plantilla de turno, con campos para el nombre del turno, hora de inicio y hora de fin.
@Entity
@Table(name = "shift_templates")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ShiftTemplate {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 50)
    @NotBlank(message = "Shift name is required")
    private String shiftName;

    @Column(nullable = false)
    @NotNull(message = "Start time is required")
    private LocalTime defaultStartTime;

    @Column(nullable = false)
    @NotNull(message = "End time is required")
    private LocalTime defaultEndTime;
}
