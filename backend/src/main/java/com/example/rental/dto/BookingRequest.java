package com.example.rental.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public record BookingRequest(
        @NotNull Long equipmentId,
        @NotBlank @Size(max = 255) String customerName,
        @Email @NotBlank @Size(max = 320) String customerEmail,
        @Pattern(regexp = "\\d{5}") String postalCode,
        @Size(max = 255) String city,
        @Size(max = 255) String state,
        @NotNull @FutureOrPresent LocalDate startDate,
        @NotNull LocalDate endDate) {
}
