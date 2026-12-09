package com.vidzai.procurement.controller;

import com.vidzai.procurement.dto.OptionDto;
import com.vidzai.procurement.repository.CategoryRepository;
import com.vidzai.procurement.repository.DepartmentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Lookup lists needed by the public registration forms (no login required). */
@RestController
@RequestMapping("/api/public")
@RequiredArgsConstructor
public class PublicController {

    private final DepartmentRepository departmentRepository;
    private final CategoryRepository categoryRepository;

    @GetMapping("/departments")
    public List<OptionDto> departments() {
        return departmentRepository.findAllByOrderByNameAsc().stream()
                .map(d -> new OptionDto(d.getId(), d.getName())).toList();
    }

    @GetMapping("/categories")
    public List<OptionDto> categories() {
        return categoryRepository.findByActiveTrueOrderByNameAsc().stream()
                .map(c -> new OptionDto(c.getId(), c.getName())).toList();
    }
}
