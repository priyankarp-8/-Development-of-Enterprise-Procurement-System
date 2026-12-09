package com.vidzai.procurement.repository;

import com.vidzai.procurement.entity.RequisitionItem;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface RequisitionItemRepository extends JpaRepository<RequisitionItem, Long> {

    List<RequisitionItem> findByRequisitionId(Long requisitionId);
}
