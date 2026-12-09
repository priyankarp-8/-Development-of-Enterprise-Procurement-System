package com.vidzai.procurement.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

public record RegisterSupplierRequest(
        @NotBlank(message = "Contact name is required") @Size(max = 100, message = "Name is too long") String name,
        @NotBlank(message = "Email is required") @Email(message = "Enter a valid email address") String email,
        @NotBlank(message = "Password is required")
        @Pattern(regexp = "^(?=.*[A-Za-z])(?=.*\\d).{8,64}$",
                message = "Password must be 8-64 characters with at least one letter and one number") String password,
        @NotBlank(message = "Phone number is required")
        @Pattern(regexp = "^[0-9+\\- ]{7,15}$", message = "Enter a valid phone number") String phone,
        @NotBlank(message = "Company name is required") @Size(max = 150, message = "Company name is too long") String companyName,
        @NotBlank(message = "Tax / GST number is required") @Size(max = 50, message = "Tax number is too long") String taxId,
        @NotBlank(message = "Address is required") @Size(max = 500, message = "Address is too long") String address,
        @NotEmpty(message = "Select at least one category") List<Long> categoryIds) {
}
