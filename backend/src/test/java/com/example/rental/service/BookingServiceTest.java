package com.example.rental.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.example.rental.dto.BookingRequest;
import com.example.rental.dto.BookingResponse;
import com.example.rental.entity.Booking;
import com.example.rental.entity.Equipment;
import com.example.rental.exception.BookingConflictException;
import com.example.rental.repository.BookingRepository;
import com.example.rental.repository.EquipmentRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;
import java.util.stream.Stream;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;

@ExtendWith(MockitoExtension.class)
class BookingServiceTest {

    @Mock
    private BookingRepository bookingRepository;

    @Mock
    private EquipmentRepository equipmentRepository;

    @InjectMocks
    private BookingService bookingService;

    private Equipment equipment;

    @BeforeEach
    void setUp() {
        equipment = new Equipment();
        equipment.setId(7L);
        equipment.setDailyRate(new BigDecimal("25.50"));
    }

    @Test
    void calculateCostUsesInclusiveDates() {
        assertEquals(new BigDecimal("25.50"), bookingService.calculateCost(
                equipment.getDailyRate(),
                LocalDate.of(2026, 11, 29),
                LocalDate.of(2026, 11, 29)));
        assertEquals(new BigDecimal("127.50"), bookingService.calculateCost(
                equipment.getDailyRate(),
                LocalDate.of(2026, 11, 29),
                LocalDate.of(2026, 12, 3)));
    }

    @ParameterizedTest(name = "{0}")
    @MethodSource("overlapCases")
    void createAppliesOverlapCheckToRequestedDateRange(
            String caseName, Long equipmentId, LocalDate start, LocalDate end, boolean overlaps) {
        Equipment selectedEquipment = new Equipment();
        selectedEquipment.setId(equipmentId);
        selectedEquipment.setDailyRate(equipment.getDailyRate());
        BookingRequest request = request(equipmentId, start, end);

        when(equipmentRepository.findById(equipmentId)).thenReturn(Optional.of(selectedEquipment));
        when(bookingRepository.existsOverlap(equipmentId, start, end, null)).thenReturn(overlaps);
        if (!overlaps) {
            when(bookingRepository.save(any(Booking.class)))
                    .thenAnswer(invocation -> invocation.getArgument(0));
        }

        if (overlaps) {
            assertThrows(BookingConflictException.class, () -> bookingService.create(request));
            verify(bookingRepository, never()).save(any(Booking.class));
        } else {
            BookingResponse response = bookingService.create(request);
            assertEquals(equipmentId, response.equipmentId());
        }
        verify(bookingRepository).existsOverlap(equipmentId, start, end, null);
    }

    static Stream<Arguments> overlapCases() {
        return Stream.of(
                Arguments.of("exact same dates conflict", 7L,
                        LocalDate.of(2026, 12, 10), LocalDate.of(2026, 12, 12), true),
                Arguments.of("partial overlap at start conflicts", 7L,
                        LocalDate.of(2026, 12, 8), LocalDate.of(2026, 12, 11), true),
                Arguments.of("partial overlap at end conflicts", 7L,
                        LocalDate.of(2026, 12, 11), LocalDate.of(2026, 12, 14), true),
                Arguments.of("requested range inside existing booking conflicts", 7L,
                        LocalDate.of(2026, 12, 11), LocalDate.of(2026, 12, 11), true),
                Arguments.of("requested range surrounds existing booking conflicts", 7L,
                        LocalDate.of(2026, 12, 8), LocalDate.of(2026, 12, 14), true),
                Arguments.of("adjacent dates are allowed", 7L,
                        LocalDate.of(2026, 12, 13), LocalDate.of(2026, 12, 14), false),
                Arguments.of("same dates on different equipment are allowed", 8L,
                        LocalDate.of(2026, 12, 10), LocalDate.of(2026, 12, 12), false));
    }

    @Test
    void updateExcludesItsOwnBookingFromOverlapCheck() {
        Booking booking = new Booking();
        booking.setId(12L);
        booking.setEquipment(equipment);
        BookingRequest request = request(
                LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 2));
        when(bookingRepository.findById(12L)).thenReturn(Optional.of(booking));
        when(equipmentRepository.findById(7L)).thenReturn(Optional.of(equipment));
        when(bookingRepository.existsOverlap(7L, request.startDate(), request.endDate(), 12L))
                .thenReturn(false);
        when(bookingRepository.save(any(Booking.class))).thenAnswer(invocation -> invocation.getArgument(0));

        BookingResponse response = bookingService.update(12L, request);

        assertEquals(new BigDecimal("51.00"), response.totalCost());
        verify(bookingRepository).existsOverlap(7L, request.startDate(), request.endDate(), 12L);
    }

    @Test
    void createStoresOptionalPostalLookupLocation() {
        BookingRequest request = new BookingRequest(
                7L,
                "Test Customer",
                "test@example.com",
                "17055",
                "Mechanicsburg",
                "PA",
                LocalDate.of(2026, 12, 1),
                LocalDate.of(2026, 12, 2));
        when(equipmentRepository.findById(7L)).thenReturn(Optional.of(equipment));
        when(bookingRepository.existsOverlap(7L, request.startDate(), request.endDate(), null))
                .thenReturn(false);
        when(bookingRepository.save(any(Booking.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        BookingResponse response = bookingService.create(request);

        assertEquals("Mechanicsburg", response.city());
        assertEquals("PA", response.state());
    }

    @Test
    void createRejectsEndDateBeforeStartDate() {
        BookingRequest request = request(
                LocalDate.of(2026, 12, 3), LocalDate.of(2026, 12, 1));
        when(equipmentRepository.findById(7L)).thenReturn(Optional.of(equipment));

        assertThrows(IllegalArgumentException.class, () -> bookingService.create(request));

        verify(bookingRepository, never()).existsOverlap(
                any(Long.class), any(LocalDate.class), any(LocalDate.class), any());
    }

    @Test
    void calculateCostRejectsEndDateBeforeStartDate() {
        assertThrows(IllegalArgumentException.class, () -> bookingService.calculateCost(
                equipment.getDailyRate(),
                LocalDate.of(2026, 12, 3),
                LocalDate.of(2026, 12, 1)));
    }

    private static BookingRequest request(LocalDate startDate, LocalDate endDate) {
        return request(7L, startDate, endDate);
    }

    private static BookingRequest request(Long equipmentId, LocalDate startDate, LocalDate endDate) {
        return new BookingRequest(
                equipmentId, "Test Customer", "test@example.com", null, null, null,
                startDate, endDate);
    }
}
