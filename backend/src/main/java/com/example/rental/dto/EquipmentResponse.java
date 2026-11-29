package com.example.rental.dto;

import java.math.BigDecimal;

public record EquipmentResponse(
        Long id,
        String name,
        String category,
        String brand,
        BigDecimal dailyRate,
        String description) {
}
