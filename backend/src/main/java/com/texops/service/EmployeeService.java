package com.texops.service;

import com.texops.dto.EmployeeDTO;
import com.texops.model.Employee;
import com.texops.repository.EmployeeRepository;
import com.texops.repository.ScheduleAssignmentRepository;
import com.texops.repository.WorkShiftRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.stream.Collectors;

// Servicio para la gestión de empleados, con métodos para CRUD, activación/desactivación, y validaciones antes de eliminar un empleado.
@Service
@RequiredArgsConstructor
@Transactional
public class EmployeeService {

    private final EmployeeRepository employeeRepository;
    private final WorkShiftRepository workShiftRepository;
    private final ScheduleAssignmentRepository scheduleAssignmentRepository;

    // Método para obtener todos los empleados convertido a DTOs.
    public List<EmployeeDTO> findAll() {
        return employeeRepository.findAll()
                .stream().map(this::toDTO).collect(Collectors.toList());
    }

    // Método para obtener solo los empleados activos convertido a DTOs.
    public List<EmployeeDTO> findAllActive() {
        return employeeRepository.findByActiveTrue()
                .stream().map(this::toDTO).collect(Collectors.toList());
    }

    // Método para obtener un empleado por su ID, convertido a DTO o lanzar una excepción si no se encuentra
    public EmployeeDTO findById(Long id) {
        return employeeRepository.findById(id)
                .map(this::toDTO)
                .orElseThrow(() -> new RuntimeException("Employee not found with id: " + id));
    }

    // Método para crear un nuevo empleado, validando que el código no exista y devolviendo el DTO del empleado creado.
    public EmployeeDTO create(EmployeeDTO dto) {
        if (employeeRepository.existsByCode(dto.getCode())) {
            throw new RuntimeException("Employee with code '" + dto.getCode() + "' already exists");
        }
        Employee employee = Employee.builder()
                .code(dto.getCode())
                .name(dto.getName())
                .active(dto.getActive() != null ? dto.getActive() : true)
                .build();
        return toDTO(employeeRepository.save(employee));
    }

    // Método para actualizar un empleado existente validando que el código no se duplique y devolviendo el DTO del empleado actualizado.
    public EmployeeDTO update(Long id, EmployeeDTO dto) {
        Employee employee = employeeRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Employee not found with id: " + id));

        if (!employee.getCode().equals(dto.getCode()) && employeeRepository.existsByCode(dto.getCode())) {
            throw new RuntimeException("Employee with code '" + dto.getCode() + "' already exists");
        }

        employee.setCode(dto.getCode());
        employee.setName(dto.getName());
        if (dto.getActive() != null) employee.setActive(dto.getActive());
        return toDTO(employeeRepository.save(employee));
    }

    // Método para eliminar un empleado, validando que no tenga turnos de trabajo o asignaciones de horario activas antes de eliminarlo.
    public void delete(Long id) {
        Employee employee = employeeRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Employee not found with id: " + id));

        if (workShiftRepository.existsByEmployeeId(id)) {
            throw new RuntimeException("No se puede eliminar al empleado '" + employee.getName()
                    + "' porque tiene turnos de trabajo registrados. Elimine los turnos primero.");
        }
        if (scheduleAssignmentRepository.existsByEmployeeId(id)) {
            throw new RuntimeException("No se puede eliminar al empleado '" + employee.getName()
                    + "' porque tiene asignaciones de horario activas. Elimine las asignaciones primero.");
        }

        employeeRepository.delete(employee);
    }

    // Método para activar o desactivar un empleado, cambiando su estado activo y devolviendo el DTO del empleado actualizado.
    public EmployeeDTO toggleActive(Long id) {
        Employee employee = employeeRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Employee not found with id: " + id));
        employee.setActive(!employee.getActive());
        return toDTO(employeeRepository.save(employee));
    }

    // Método privado para convertir una entidad Employee a un DTO EmployeeDTO.
    private EmployeeDTO toDTO(Employee e) {
        return EmployeeDTO.builder()
                .id(e.getId())
                .code(e.getCode())
                .name(e.getName())
                .active(e.getActive())
                .build();
    }
}
