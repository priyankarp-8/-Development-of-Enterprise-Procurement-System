package com.vidzai.procurement.repository;

import com.vidzai.procurement.entity.SupplierPerformance;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface SupplierPerformanceRepository extends JpaRepository<SupplierPerformance, Long> {

    List<SupplierPerformance> findBySupplierIdOrderByRecordedAtDesc(Long supplierId);
}
