package com.mockinterview.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record SubmitAnswerRequest(
        @NotNull(message = "questionId is required") Long questionId,
        @NotBlank(message = "answer must not be empty")
        @Size(min = 2, max = 6000, message = "answer must be between 2 and 6000 characters") String answer) {
}
