package com.vidzai.procurement.dto;

public record UserDto(Long id, String name, String email, String role, String phone,
                      Long departmentId, String departmentName, Integer approvalLevel,
                      String companyName) {
}
