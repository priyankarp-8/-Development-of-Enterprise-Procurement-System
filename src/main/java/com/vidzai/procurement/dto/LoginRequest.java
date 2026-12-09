package com.vidzai.procurement.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

/** portal = CUSTOMER | ADMIN | SUPPLIER (the login page the user came from). */
public record LoginRequest(
        @NotBlank(message = "Email is required") @Email(message = "Enter a valid email address") String email,
        @NotBlank(message = "Password is required") String password,
        String portal) {
}
