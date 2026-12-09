package com.vidzai.procurement.repository;

import com.vidzai.procurement.entity.PurchaseRequisition;
import com.vidzai.procurement.entity.enums.RequisitionStatus;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface PurchaseRequisitionRepository extends JpaRepository<PurchaseRequisition, Long> {

    Optional<PurchaseRequisition> findByPrNumber(String prNumber);

    List<PurchaseRequisition> findByRequesterIdOrderByCreatedAtDesc(Long requesterId);

    List<PurchaseRequisition> findByStatusOrderByCreatedAtDesc(RequisitionStatus status);

    long countByStatus(RequisitionStatus status);
}
