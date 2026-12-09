package com.vidzai.procurement.repository;

import com.vidzai.procurement.entity.PoStatusHistory;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface PoStatusHistoryRepository extends JpaRepository<PoStatusHistory, Long> {

    List<PoStatusHistory> findByPurchaseOrderIdOrderByChangedAtAsc(Long poId);
}
