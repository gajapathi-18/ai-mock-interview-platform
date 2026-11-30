package com.mockinterview.exception;

import org.springframework.http.HttpStatus;

/** Raised when the Gemini API is unavailable, misconfigured or returns unusable output. */
public class AiServiceException extends ApiException {
    public AiServiceException(String message, HttpStatus status) {
        super(message, status);
    }
}
