package com.example.rental.repository;

import com.example.rental.entity.Booking;
import java.time.LocalDate;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface BookingRepository extends JpaRepository<Booking, Long> {

    boolean existsByEquipmentId(Long equipmentId);

    @Query("""
            SELECT COUNT(b) > 0 FROM Booking b
            WHERE b.equipment.id = :equipmentId
              AND (:excludeId IS NULL OR b.id <> :excludeId)
              AND b.startDate <= :end AND b.endDate >= :start
            """)
    boolean existsOverlap(@Param("equipmentId") Long equipmentId,
                          @Param("start") LocalDate start,
                          @Param("end") LocalDate end,
                          @Param("excludeId") Long excludeId);
}
