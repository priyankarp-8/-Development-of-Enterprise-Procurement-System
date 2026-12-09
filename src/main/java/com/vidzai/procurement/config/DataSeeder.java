
package com.vidzai.procurement.config;

import com.vidzai.procurement.entity.Category;
import com.vidzai.procurement.entity.Department;
import com.vidzai.procurement.entity.User;
import com.vidzai.procurement.entity.enums.Role;
import com.vidzai.procurement.repository.CategoryRepository;
import com.vidzai.procurement.repository.DepartmentRepository;
import com.vidzai.procurement.repository.UserRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;

@Slf4j
@Component
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final DepartmentRepository departmentRepository;
    private final CategoryRepository categoryRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.admin.name}")
    private String adminName;

    @Value("${app.admin.email}")
    private String adminEmail;

    @Value("${app.admin.password}")
    private String adminPassword;

    @Override
    public void run(String... args) {

        seedDepartments();
        seedCategories();

        seedAdmin(adminName, adminEmail, 3);

        seedAdmin(
            "Procurement Manager",
            "manager@procurement.com",
            1
        );

        seedAdmin(
            "Finance Controller",
            "finance@procurement.com",
            2
        );
    }

    private void seedDepartments() {

        if (departmentRepository.count() > 0) {
            return;
        }

        String[][] rows = {
            {"Information Technology", "IT", "5000000"},
            {"Finance", "FIN", "2000000"},
            {"Human Resources", "HR", "1000000"},
            {"Operations", "OPS", "4000000"},
            {"Procurement", "PRC", "1500000"}
        };

        for (String[] r : rows) {

            Department department = Department.builder()
                .name(r[0])
                .code(r[1])
                .budgetLimit(new BigDecimal(r[2]))
                .build();

            departmentRepository.save(department);
        }

        log.info("Departments seeded successfully");
    }

    private void seedCategories() {

        if (categoryRepository.count() > 0) {
            return;
        }

        String[][] rows = {
            {"IT Hardware", "Laptops, servers and networking"},
            {"Software & Licenses", "Software subscriptions"},
            {"Office Supplies", "Stationery and office supplies"},
            {"Furniture", "Office furniture"},
            {"Professional Services", "Consulting and maintenance"}
        };

        for (String[] r : rows) {

            Category category = Category.builder()
                .name(r[0])
                .description(r[1])
                .active(true)
                .build();

            categoryRepository.save(category);
        }

        log.info("Categories seeded successfully");
    }

    private void seedAdmin(
            String name,
            String email,
            int approvalLevel) {

        String normalized = email.trim().toLowerCase();

        if (userRepository.existsByEmail(normalized)) {

            log.info(
                "Admin account already exists: {}",
                normalized
            );

            return;
        }

        Department procurement =
            departmentRepository.findByCode("PRC").orElse(null);

        User admin = User.builder()
            .name(name)
            .email(normalized)
            .password(passwordEncoder.encode(adminPassword))
            .role(Role.ADMIN)
            .approvalLevel(approvalLevel)
            .department(procurement)
            .build();

        userRepository.save(admin);

        log.info(
            "Admin account created successfully: {}",
            normalized
        );
        
    }
}
