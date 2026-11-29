package com.example.rental.service;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.example.rental.entity.Equipment;
import com.example.rental.exception.EquipmentInUseException;
import com.example.rental.exception.ResourceNotFoundException;
import com.example.rental.repository.BookingRepository;
import com.example.rental.repository.EquipmentRepository;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class EquipmentServiceTest {

    @Mock
    private EquipmentRepository equipmentRepository;

    @Mock
    private BookingRepository bookingRepository;

    @InjectMocks
    private EquipmentService equipmentService;

    @Test
    void deleteRejectsEquipmentWithBookings() {
        Equipment equipment = new Equipment();
        when(equipmentRepository.findById(1L)).thenReturn(Optional.of(equipment));
        when(bookingRepository.existsByEquipmentId(1L)).thenReturn(true);

        assertThrows(EquipmentInUseException.class, () -> equipmentService.delete(1L));

        verify(equipmentRepository, never()).delete(equipment);
    }

    @Test
    void deleteRemovesEquipmentWithoutBookings() {
        Equipment equipment = new Equipment();
        when(equipmentRepository.findById(1L)).thenReturn(Optional.of(equipment));
        when(bookingRepository.existsByEquipmentId(1L)).thenReturn(false);

        equipmentService.delete(1L);

        verify(equipmentRepository).delete(equipment);
    }

    @Test
    void deleteRejectsUnknownEquipment() {
        when(equipmentRepository.findById(1L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> equipmentService.delete(1L));

        verify(bookingRepository, never()).existsByEquipmentId(1L);
    }
}
