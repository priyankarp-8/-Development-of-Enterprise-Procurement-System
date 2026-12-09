package com.vidzai.procurement.repository;

import com.vidzai.procurement.entity.ApiClient;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ApiClientRepository extends JpaRepository<ApiClient, Long> {

    Optional<ApiClient> findByApiKeyHash(String apiKeyHash);
}
