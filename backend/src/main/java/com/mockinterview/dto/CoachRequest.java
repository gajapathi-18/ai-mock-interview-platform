package com.mockinterview.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CoachRequest(
        @NotBlank(message = "message must not be empty")
        @Size(max = 1000, message = "message must be 1000 characters or fewer")
        String message) {
}
