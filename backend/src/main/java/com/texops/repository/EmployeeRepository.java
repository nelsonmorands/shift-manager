package com.texops.repository;

import com.texops.model.Employee;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

// Repositorio para la entidad Employee, con métodos personalizados para buscar por código, obtener empleados activos y verificar la existencia de un código.
@Repository
public interface EmployeeRepository extends JpaRepository<Employee, Long> {
    Optional<Employee> findByCode(String code);
    List<Employee> findByActiveTrue();
    boolean existsByCode(String code);
}
