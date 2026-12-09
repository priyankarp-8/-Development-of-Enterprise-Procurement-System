package com.vidzai.procurement.repository;

import com.vidzai.procurement.entity.Supplier;
import com.vidzai.procurement.entity.enums.SupplierStatus;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface SupplierRepository extends JpaRepository<Supplier, Long> {

    Optional<Supplier> findByUserId(Long userId);

    List<Supplier> findByStatus(SupplierStatus status);

    long countByStatus(SupplierStatus status);
}
