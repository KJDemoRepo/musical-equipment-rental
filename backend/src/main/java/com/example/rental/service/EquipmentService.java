package com.example.rental.service;

import com.example.rental.dto.EquipmentRequest;
import com.example.rental.dto.EquipmentResponse;
import com.example.rental.entity.Equipment;
import com.example.rental.exception.EquipmentInUseException;
import com.example.rental.exception.ResourceNotFoundException;
import com.example.rental.repository.BookingRepository;
import com.example.rental.repository.EquipmentRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class EquipmentService {

    private final EquipmentRepository equipmentRepository;
    private final BookingRepository bookingRepository;

    public EquipmentService(EquipmentRepository equipmentRepository,
                            BookingRepository bookingRepository) {
        this.equipmentRepository = equipmentRepository;
        this.bookingRepository = bookingRepository;
    }

    @Transactional(readOnly = true)
    public List<EquipmentResponse> findAll() {
        return equipmentRepository.findAll().stream()
                .map(EquipmentService::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public EquipmentResponse findById(Long id) {
        return toResponse(getEquipment(id));
    }

    @Transactional
    public EquipmentResponse create(EquipmentRequest request) {
        Equipment equipment = new Equipment();
        applyRequest(equipment, request);
        return toResponse(equipmentRepository.save(equipment));
    }

    @Transactional
    public EquipmentResponse update(Long id, EquipmentRequest request) {
        Equipment equipment = getEquipment(id);
        applyRequest(equipment, request);
        return toResponse(equipmentRepository.save(equipment));
    }

    @Transactional
    public void delete(Long id) {
        Equipment equipment = getEquipment(id);
        if (bookingRepository.existsByEquipmentId(id)) {
            throw new EquipmentInUseException("Cannot delete equipment with existing bookings");
        }
        equipmentRepository.delete(equipment);
    }

    private Equipment getEquipment(Long id) {
        return equipmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Equipment not found"));
    }

    private static void applyRequest(Equipment equipment, EquipmentRequest request) {
        equipment.setName(request.name());
        equipment.setCategory(request.category());
        equipment.setBrand(request.brand());
        equipment.setDailyRate(request.dailyRate());
        equipment.setDescription(request.description());
    }

    private static EquipmentResponse toResponse(Equipment equipment) {
        return new EquipmentResponse(
                equipment.getId(),
                equipment.getName(),
                equipment.getCategory(),
                equipment.getBrand(),
                equipment.getDailyRate(),
                equipment.getDescription());
    }
}
