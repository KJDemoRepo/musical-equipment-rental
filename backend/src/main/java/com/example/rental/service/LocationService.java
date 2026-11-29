package com.example.rental.service;

import com.example.rental.dto.LocationDto;
import com.example.rental.exception.ExternalServiceException;
import com.example.rental.exception.ResourceNotFoundException;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;

@Service
public class LocationService {

    private static final String LOOKUP_URL = "https://api.zippopotam.us/us/{zip}";

    private final RestTemplate restTemplate;

    public LocationService(RestTemplate restTemplate) {
        this.restTemplate = restTemplate;
    }

    public LocationDto lookup(String postalCode) {
        try {
            ZippoResponse response =
                    restTemplate.getForObject(LOOKUP_URL, ZippoResponse.class, postalCode);
            if (response == null || response.places() == null || response.places().isEmpty()) {
                throw new ExternalServiceException("Invalid response from location service");
            }

            ZippoPlace place = response.places().get(0);
            if (place == null || place.placeName() == null || place.stateAbbreviation() == null) {
                throw new ExternalServiceException("Invalid response from location service");
            }

            return new LocationDto(postalCode, place.placeName(), place.stateAbbreviation());
        } catch (HttpClientErrorException.NotFound exception) {
            throw new ResourceNotFoundException("Postal code not found");
        } catch (RestClientException exception) {
            throw new ExternalServiceException("Location service unavailable", exception);
        }
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record ZippoResponse(List<ZippoPlace> places) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record ZippoPlace(
            @JsonProperty("place name") String placeName,
            @JsonProperty("state abbreviation") String stateAbbreviation) {
    }
}
