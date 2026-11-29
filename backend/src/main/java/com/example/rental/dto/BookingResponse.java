package com.example.rental.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record BookingResponse(
        Long id,
        Long equipmentId,
        String customerName,
        String customerEmail,
        String postalCode,
        String city,
        String state,
        LocalDate startDate,
        LocalDate endDate,
        BigDecimal totalCost) {
}
