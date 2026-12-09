package com.vidzai.procurement.repository;

import com.vidzai.procurement.entity.ApprovalHierarchy;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ApprovalHierarchyRepository extends JpaRepository<ApprovalHierarchy, Long> {

    List<ApprovalHierarchy> findByDepartmentIdOrderByLevelNoAsc(Long departmentId);

    List<ApprovalHierarchy> findAllByOrderByDepartmentIdAscLevelNoAsc();
}
