package com.vidzai.procurement.repository;

import com.vidzai.procurement.entity.WorkflowException;
import com.vidzai.procurement.entity.enums.ExceptionStatus;
import com.vidzai.procurement.entity.enums.ExceptionType;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface WorkflowExceptionRepository extends JpaRepository<WorkflowException, Long> {

    List<WorkflowException> findByStatusOrderByCreatedAtDesc(ExceptionStatus status);

    boolean existsByRequisitionIdAndTypeAndStatus(Long requisitionId, ExceptionType type, ExceptionStatus status);
}
