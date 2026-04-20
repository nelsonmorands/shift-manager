package com.texops.repository;

import com.texops.model.ShiftTemplate;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

// Repositorio para la entidad ShiftTemplate, con métodos personalizados para verificar la existencia de un nombre de turno
@Repository
public interface ShiftTemplateRepository extends JpaRepository<ShiftTemplate, Long> {
    boolean existsByShiftName(String shiftName);
}
