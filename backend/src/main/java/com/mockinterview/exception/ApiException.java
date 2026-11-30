package com.mockinterview.exception;

import org.springframework.http.HttpStatus;

/** Base class for errors that should be returned to the client as JSON. */
public class ApiException extends RuntimeException {

    private final HttpStatus status;

    public ApiException(String message, HttpStatus status) {
        super(message);
        this.status = status;
    }

    public HttpStatus getStatus() {
        return status;
    }
}
