package com.vidzai.procurement.service;

import com.vidzai.procurement.dto.*;
import com.vidzai.procurement.entity.Category;
import com.vidzai.procurement.entity.Department;
import com.vidzai.procurement.entity.Supplier;
import com.vidzai.procurement.entity.User;
import com.vidzai.procurement.entity.enums.Role;
import com.vidzai.procurement.entity.enums.SupplierStatus;
import com.vidzai.procurement.exception.BadRequestException;
import com.vidzai.procurement.exception.ForbiddenException;
import com.vidzai.procurement.exception.ResourceNotFoundException;
import com.vidzai.procurement.repository.CategoryRepository;
import com.vidzai.procurement.repository.DepartmentRepository;
import com.vidzai.procurement.repository.SupplierRepository;
import com.vidzai.procurement.repository.UserRepository;
import com.vidzai.procurement.security.JwtUtil;
import com.vidzai.procurement.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final DepartmentRepository departmentRepository;
    private final CategoryRepository categoryRepository;
    private final SupplierRepository supplierRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtUtil jwtUtil;

    @Transactional
    public MessageResponse registerCustomer(RegisterCustomerRequest req) {
        String email = normalize(req.email());
        if (userRepository.existsByEmail(email)) {
            throw new BadRequestException("An account with this email already exists.");
        }
        Department department = departmentRepository.findById(req.departmentId())
                .orElseThrow(() -> new BadRequestException("Selected department does not exist."));

        userRepository.save(User.builder()
                .name(req.name().trim())
                .email(email)
                .password(passwordEncoder.encode(req.password()))
                .phone(blankToNull(req.phone()))
                .role(Role.CUSTOMER)
                .department(department)
                .build());
        return new MessageResponse("Registration successful. You can now sign in.");
    }

    @Transactional
    public MessageResponse registerSupplier(RegisterSupplierRequest req) {
        String email = normalize(req.email());
        if (userRepository.existsByEmail(email)) {
            throw new BadRequestException("An account with this email already exists.");
        }
        List<Category> found = categoryRepository.findAllById(req.categoryIds());
        if (found.isEmpty() || found.size() != new HashSet<>(req.categoryIds()).size()) {
            throw new BadRequestException("One or more selected categories do not exist.");
        }

        User user = userRepository.save(User.builder()
                .name(req.name().trim())
                .email(email)
                .password(passwordEncoder.encode(req.password()))
                .phone(blankToNull(req.phone()))
                .role(Role.SUPPLIER)
                .build());

        supplierRepository.save(Supplier.builder()
                .user(user)
                .companyName(req.companyName().trim())
                .taxId(req.taxId().trim())
                .phone(blankToNull(req.phone()))
                .address(req.address().trim())
                .status(SupplierStatus.PENDING)
                .categories(new HashSet<>(found))
                .build());
        return new MessageResponse("Registration submitted. You can sign in once an administrator approves your company.");
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest req) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(normalize(req.email()), req.password()));
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();

        if (req.portal() != null && !req.portal().isBlank()
                && !principal.getRole().name().equalsIgnoreCase(req.portal())) {
            throw new ForbiddenException("This account is not a " + req.portal().toLowerCase()
                    + " account. Please use the correct login page.");
        }
        if (principal.getRole() == Role.SUPPLIER) {
            Supplier supplier = supplierRepository.findByUserId(principal.getId())
                    .orElseThrow(() -> new ForbiddenException("Supplier profile not found. Contact an administrator."));
            switch (supplier.getStatus()) {
                case PENDING -> throw new ForbiddenException("Your company is still waiting for administrator approval.");
                case REJECTED -> throw new ForbiddenException("Your supplier registration was rejected. Contact the procurement team.");
                case SUSPENDED -> throw new ForbiddenException("Your supplier account is suspended. Contact the procurement team.");
                default -> { /* APPROVED: continue */ }
            }
        }
        return new AuthResponse(jwtUtil.generateToken(principal), principal.getId(), principal.getName(),
                principal.getUsername(), principal.getRole().name(), redirectFor(principal.getRole()));
    }

    @Transactional(readOnly = true)
    public UserDto currentUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        String company = null;
        if (user.getRole() == Role.SUPPLIER) {
            company = supplierRepository.findByUserId(userId).map(Supplier::getCompanyName).orElse(null);
        }
        Department d = user.getDepartment();
        return new UserDto(user.getId(), user.getName(), user.getEmail(), user.getRole().name(), user.getPhone(),
                d == null ? null : d.getId(), d == null ? null : d.getName(), user.getApprovalLevel(), company);
    }

    @Transactional
    public MessageResponse changePassword(Long userId, ChangePasswordRequest req) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        if (!passwordEncoder.matches(req.currentPassword(), user.getPassword())) {
            throw new BadRequestException("Current password is incorrect.");
        }
        if (passwordEncoder.matches(req.newPassword(), user.getPassword())) {
            throw new BadRequestException("New password must be different from the current password.");
        }
        user.setPassword(passwordEncoder.encode(req.newPassword()));
        userRepository.save(user);
        return new MessageResponse("Password updated.");
    }

    private String redirectFor(Role role) {
        return switch (role) {
            case CUSTOMER -> "/customer/dashboard.html";
            case ADMIN -> "/admin/dashboard.html";
            case SUPPLIER -> "/supplier/dashboard.html";
        };
    }

    private String normalize(String email) {
        return email.trim().toLowerCase();
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
