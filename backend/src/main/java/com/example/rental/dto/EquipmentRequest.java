package com.example.rental.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record EquipmentRequest(
        @NotBlank @Size(max = 255) String name,
        @NotBlank @Size(max = 255) String category,
        @Size(max = 255) String brand,
        @NotNull @DecimalMin(value = "0.01") BigDecimal dailyRate,
        @Size(max = 2000) String description) {
}
