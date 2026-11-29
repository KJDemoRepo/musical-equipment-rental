package com.example.rental.controller;

import com.example.rental.dto.LocationDto;
import com.example.rental.service.LocationService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/locations")
public class LocationController {

    private final LocationService locationService;

    public LocationController(LocationService locationService) {
        this.locationService = locationService;
    }

    @GetMapping("/{postalCode}")
    public LocationDto lookup(@PathVariable String postalCode) {
        return locationService.lookup(postalCode);
    }
}
