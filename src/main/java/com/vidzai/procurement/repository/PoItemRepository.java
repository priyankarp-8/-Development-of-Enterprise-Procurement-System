package com.vidzai.procurement.repository;

import com.vidzai.procurement.entity.PoItem;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface PoItemRepository extends JpaRepository<PoItem, Long> {

    List<PoItem> findByPurchaseOrderId(Long poId);
}
