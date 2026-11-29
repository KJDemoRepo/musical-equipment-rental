package com.example.rental.exception;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import com.example.rental.controller.BookingController;
import com.example.rental.dto.ApiError;
import com.example.rental.dto.BookingRequest;
import java.lang.reflect.Method;
import org.junit.jupiter.api.Test;
import org.springframework.core.MethodParameter;
import org.springframework.http.HttpStatus;
import org.springframework.validation.BeanPropertyBindingResult;
import org.springframework.web.bind.MethodArgumentNotValidException;

class GlobalExceptionHandlerTest {

    private final GlobalExceptionHandler handler = new GlobalExceptionHandler();

    @Test
    void conflictExceptionsReturnConflictApiError() {
        var response = handler.conflict(new BookingConflictException("Dates unavailable"));

        assertEquals(HttpStatus.CONFLICT, response.getStatusCode());
        assertEquals("Dates unavailable", response.getBody().message());
        assertEquals("Conflict", response.getBody().error());
    }

    @Test
    void invalidRequestIncludesFieldErrors() throws NoSuchMethodException {
        ValidationTarget target = new ValidationTarget();
        BeanPropertyBindingResult bindingResult =
                new BeanPropertyBindingResult(target, "bookingRequest");
        bindingResult.rejectValue("customerEmail", "Email", "must be a valid email");
        Method method = BookingController.class.getDeclaredMethod("create", BookingRequest.class);
        MethodArgumentNotValidException exception = new MethodArgumentNotValidException(
                new MethodParameter(method, 0), bindingResult);

        var response = handler.invalid(exception);

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertEquals("Validation failed", response.getBody().message());
        assertEquals("must be a valid email",
                response.getBody().fieldErrors().get("customerEmail"));
    }

    @Test
    void externalServiceErrorsReturnServiceUnavailable() {
        var response = handler.external(new ExternalServiceException("Location lookup failed"));

        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, response.getStatusCode());
        assertEquals("Location lookup failed", response.getBody().message());
    }

    @Test
    void notFoundErrorUsesCommonApiErrorShape() {
        var response = handler.notFound(new ResourceNotFoundException("Booking not found"));
        ApiError body = response.getBody();

        assertEquals(HttpStatus.NOT_FOUND, response.getStatusCode());
        assertEquals(404, body.status());
        assertEquals("Not Found", body.error());
        assertEquals("Booking not found", body.message());
        assertNull(body.fieldErrors());
    }

    public static class ValidationTarget {
        private String customerEmail;

        public String getCustomerEmail() {
            return customerEmail;
        }

        public void setCustomerEmail(String customerEmail) {
            this.customerEmail = customerEmail;
        }
    }
}
