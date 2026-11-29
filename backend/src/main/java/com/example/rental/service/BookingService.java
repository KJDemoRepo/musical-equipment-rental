package com.example.rental.service;

import com.example.rental.dto.BookingRequest;
import com.example.rental.dto.BookingResponse;
import com.example.rental.entity.Booking;
import com.example.rental.entity.Equipment;
import com.example.rental.exception.BookingConflictException;
import com.example.rental.exception.InvalidBookingDatesException;
import com.example.rental.exception.ResourceNotFoundException;
import com.example.rental.repository.BookingRepository;
import com.example.rental.repository.EquipmentRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BookingService {

    private final BookingRepository bookingRepository;
    private final EquipmentRepository equipmentRepository;

    public BookingService(BookingRepository bookingRepository,
                          EquipmentRepository equipmentRepository) {
        this.bookingRepository = bookingRepository;
        this.equipmentRepository = equipmentRepository;
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> findAll() {
        return bookingRepository.findAll().stream()
                .map(BookingService::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public BookingResponse findById(Long id) {
        return toResponse(getBooking(id));
    }

    @Transactional
    public BookingResponse create(BookingRequest request) {
        Equipment equipment = getEquipment(request.equipmentId());
        validateDates(request.startDate(), request.endDate());
        rejectOverlappingBooking(equipment.getId(), request, null);

        Booking booking = new Booking();
        applyRequest(booking, equipment, request);
        return toResponse(bookingRepository.save(booking));
    }

    @Transactional
    public BookingResponse update(Long id, BookingRequest request) {
        Booking booking = getBooking(id);
        Equipment equipment = getEquipment(request.equipmentId());
        validateDates(request.startDate(), request.endDate());
        rejectOverlappingBooking(equipment.getId(), request, id);

        applyRequest(booking, equipment, request);
        return toResponse(bookingRepository.save(booking));
    }

    @Transactional
    public void delete(Long id) {
        bookingRepository.delete(getBooking(id));
    }

    public BigDecimal calculateCost(BigDecimal dailyRate, LocalDate startDate, LocalDate endDate) {
        validateDates(startDate, endDate);
        long days = ChronoUnit.DAYS.between(startDate, endDate) + 1;
        return dailyRate.multiply(BigDecimal.valueOf(days));
    }

    private void rejectOverlappingBooking(Long equipmentId, BookingRequest request, Long excludeId) {
        if (bookingRepository.existsOverlap(
                equipmentId, request.startDate(), request.endDate(), excludeId)) {
            throw new BookingConflictException("Equipment already booked for these dates");
        }
    }

    private static void validateDates(LocalDate startDate, LocalDate endDate) {
        if (endDate.isBefore(startDate)) {
            throw new InvalidBookingDatesException("End date must be on or after start date");
        }
    }

    private Booking getBooking(Long id) {
        return bookingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found"));
    }

    private Equipment getEquipment(Long id) {
        return equipmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Equipment not found"));
    }

    private void applyRequest(Booking booking, Equipment equipment, BookingRequest request) {
        booking.setEquipment(equipment);
        booking.setCustomerName(request.customerName());
        booking.setCustomerEmail(request.customerEmail());
        booking.setPostalCode(request.postalCode());
        booking.setCity(request.city());
        booking.setState(request.state());
        booking.setStartDate(request.startDate());
        booking.setEndDate(request.endDate());
        booking.setTotalCost(calculateCost(
                equipment.getDailyRate(), request.startDate(), request.endDate()));
    }

    private static BookingResponse toResponse(Booking booking) {
        return new BookingResponse(
                booking.getId(),
                booking.getEquipment().getId(),
                booking.getCustomerName(),
                booking.getCustomerEmail(),
                booking.getPostalCode(),
                booking.getCity(),
                booking.getState(),
                booking.getStartDate(),
                booking.getEndDate(),
                booking.getTotalCost());
    }
}
