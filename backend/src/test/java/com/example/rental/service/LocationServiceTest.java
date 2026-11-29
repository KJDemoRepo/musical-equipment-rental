package com.example.rental.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

import com.example.rental.dto.LocationDto;
import com.example.rental.exception.ExternalServiceException;
import com.example.rental.exception.ResourceNotFoundException;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestTemplate;

@ExtendWith(MockitoExtension.class)
class LocationServiceTest {

    @Mock
    private RestTemplate restTemplate;

    @InjectMocks
    private LocationService locationService;

    @Test
    void lookupMapsPostalLocation() {
        LocationService.ZippoResponse response = new LocationService.ZippoResponse(List.of(
                new LocationService.ZippoPlace("Mechanicsburg", "PA")));
        when(restTemplate.getForObject(
                eq("https://api.zippopotam.us/us/{zip}"),
                eq(LocationService.ZippoResponse.class),
                eq("17055"))).thenReturn(response);

        LocationDto location = locationService.lookup("17055");

        assertEquals(new LocationDto("17055", "Mechanicsburg", "PA"), location);
    }

    @Test
    void lookupMapsUnknownPostalCodeToNotFound() {
        when(restTemplate.getForObject(
                eq("https://api.zippopotam.us/us/{zip}"),
                eq(LocationService.ZippoResponse.class),
                eq("00000")))
                .thenThrow(HttpClientErrorException.create(
                        HttpStatus.NOT_FOUND, "Not Found", HttpHeaders.EMPTY, new byte[0], null));

        assertThrows(ResourceNotFoundException.class, () -> locationService.lookup("00000"));
    }

    @Test
    void lookupMapsTimeoutToExternalServiceFailure() {
        when(restTemplate.getForObject(
                eq("https://api.zippopotam.us/us/{zip}"),
                eq(LocationService.ZippoResponse.class),
                eq("17055")))
                .thenThrow(new ResourceAccessException("Read timed out"));

        assertThrows(ExternalServiceException.class, () -> locationService.lookup("17055"));
    }

    @Test
    void lookupRejectsEmptyProviderResponse() {
        when(restTemplate.getForObject(
                eq("https://api.zippopotam.us/us/{zip}"),
                eq(LocationService.ZippoResponse.class),
                eq("17055")))
                .thenReturn(new LocationService.ZippoResponse(List.of()));

        assertThrows(ExternalServiceException.class, () -> locationService.lookup("17055"));
    }
}
