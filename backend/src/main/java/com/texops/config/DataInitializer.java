package com.texops.config;

import com.texops.model.Employee;
import com.texops.model.ScheduleAssignment;
import com.texops.model.ShiftTemplate;
import com.texops.repository.EmployeeRepository;
import com.texops.repository.ScheduleAssignmentRepository;
import com.texops.repository.ShiftTemplateRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

// Clase para inicializar datos de prueba en la base de datos al iniciar la aplicación
// Se anota con @Component para que Spring la detecte automáticamente y la ejecute al arrancar la aplicación
// Se utiliza @Slf4j para habilitar el logging y @RequiredArgsConstructor para inyectar las dependencias de los repositorios
// Implementa CommandLineRunner para ejecutar el método run() al iniciar la aplicación
@Slf4j
@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final EmployeeRepository employeeRepository;
    private final ShiftTemplateRepository shiftTemplateRepository;
    private final ScheduleAssignmentRepository scheduleAssignmentRepository;
    
    // Al iniciar la aplicación, este método se ejecutará para cargar datos de prueba si la base de datos está vacía.
    // Se marca como @Transactional para asegurar que todas las operaciones de carga se realicen en una sola transacción.
    @Override
    @Transactional
    public void run(String... args) {
        if (employeeRepository.count() > 0) {
            log.info("DataInitializer: datos existentes, se omite la carga inicial.");
            return;
        }

        log.info("DataInitializer: cargando datos iniciales...");

        // Datos de empleados
        Employee emp1 = save(Employee.builder().code("EMP001").name("Juan García").active(true).build());
        Employee emp2 = save(Employee.builder().code("EMP002").name("María López").active(true).build());
        Employee emp3 = save(Employee.builder().code("EMP003").name("Carlos Martínez").active(true).build());
        Employee emp4 = save(Employee.builder().code("EMP004").name("Ana Rodríguez").active(true).build());
        Employee emp5 = save(Employee.builder().code("EMP005").name("Pedro Sánchez").active(true).build());
        Employee emp6 = save(Employee.builder().code("EMP006").name("Laura Fernández").active(true).build());
        Employee emp7 = save(Employee.builder().code("EMP007").name("Miguel Torres").active(true).build());
        Employee emp8 = save(Employee.builder().code("EMP008").name("Sofía Ramírez").active(true).build());
        save(Employee.builder().code("EMP009").name("Jorge Díaz").active(false).build());

        // Plantillas de turnos
        ShiftTemplate matutino  = save(ShiftTemplate.builder().shiftName("Turno Matutino")
                .defaultStartTime(LocalTime.of(6, 0)).defaultEndTime(LocalTime.of(14, 0)).build());
        ShiftTemplate vespertino = save(ShiftTemplate.builder().shiftName("Turno Vespertino")
                .defaultStartTime(LocalTime.of(14, 0)).defaultEndTime(LocalTime.of(22, 0)).build());
        ShiftTemplate completo  = save(ShiftTemplate.builder().shiftName("Turno Completo")
                .defaultStartTime(LocalTime.of(8, 0)).defaultEndTime(LocalTime.of(17, 0)).build());
        ShiftTemplate mediManana = save(ShiftTemplate.builder().shiftName("Medio Turno Mañana")
                .defaultStartTime(LocalTime.of(8, 0)).defaultEndTime(LocalTime.of(12, 0)).build());
        ShiftTemplate mediTarde = save(ShiftTemplate.builder().shiftName("Medio Turno Tarde")
                .defaultStartTime(LocalTime.of(13, 0)).defaultEndTime(LocalTime.of(17, 0)).build());

        // Asignaciones de turnos
        LocalDate desde = LocalDate.of(2026, 1, 1);

        // Definición de días de la semana
        // Lun–Vie (1–5)
        List<Integer> lv  = days(1, 2, 3, 4, 5);
        // Lun–Sáb (1–6)
        List<Integer> lvs = days(1, 2, 3, 4, 5, 6);
        // Sáb–Dom (6–7)
        List<Integer> sd  = days(6, 7);
        // Lun–Mié (1–3)
        List<Integer> lmc = days(1, 2, 3);

        // Empleados con turno único Lun–Vie
        assign(emp1, matutino,   lv,  desde, null);
        assign(emp2, vespertino, lv,  desde, null);
        assign(emp3, completo,   lvs, desde, null);

        // Ana: dos medios turnos no superpuestos (08–12 y 13–17) Lun–Vie
        assign(emp4, mediManana, lv, desde, LocalDate.of(2026, 12, 31));
        assign(emp4, mediTarde,  lv, desde, LocalDate.of(2026, 12, 31));

        // Pedro: turno de fin de semana
        assign(emp5, matutino, sd, desde, null);

        // Laura: vespertino solo Lun–Mié
        assign(emp6, vespertino, lmc, desde, null);

        // Miguel: turno completo Lun–Vie
        assign(emp7, completo, lv, desde, null);

        // Sofía: matutino Lun–Sáb
        assign(emp8, matutino, lvs, desde, null);

        // Jorge (inactivo): sin asignación
        log.info("DataInitializer: {} empleados, {} plantillas, {} asignaciones cargadas.",
                employeeRepository.count(), shiftTemplateRepository.count(), scheduleAssignmentRepository.count());
    }

    // Métodos auxiliares para simplificar la creación y asignación de datos

    private Employee save(Employee e) {
        return employeeRepository.save(e);
    }

    private ShiftTemplate save(ShiftTemplate t) {
        return shiftTemplateRepository.save(t);
    }

    // Método para asignar un turno a un empleado con una plantilla, días de la semana y rango de fechas
    private void assign(Employee employee, ShiftTemplate template,
                        List<Integer> daysOfWeek, LocalDate startDate, LocalDate endDate) {
        scheduleAssignmentRepository.save(ScheduleAssignment.builder()
                .employee(employee)
                .shiftTemplate(template)
                .daysOfWeek(new ArrayList<>(daysOfWeek))
                .startDate(startDate)
                .endDate(endDate)
                .build());
    }

    // Método auxiliar para crear una lista de días de la semana a partir de un varargs de enteros
    private List<Integer> days(Integer... d) {
        return new ArrayList<>(List.of(d));
    }
}
