package com.example.rental.exception;

public class EquipmentInUseException extends RuntimeException {

    public EquipmentInUseException(String message) {
        super(message);
    }
}
