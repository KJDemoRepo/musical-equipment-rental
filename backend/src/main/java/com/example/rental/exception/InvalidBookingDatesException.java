package com.example.rental.exception;

public class InvalidBookingDatesException extends IllegalArgumentException {

    public InvalidBookingDatesException(String message) {
        super(message);
    }
}
