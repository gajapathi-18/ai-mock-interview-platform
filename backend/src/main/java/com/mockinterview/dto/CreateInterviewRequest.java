package com.mockinterview.dto;

import com.mockinterview.model.Difficulty;
import com.mockinterview.model.InterviewCategory;
import com.mockinterview.model.InterviewMode;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record CreateInterviewRequest(
        @NotNull(message = "category is required") InterviewCategory category,
        @NotNull(message = "difficulty is required") Difficulty difficulty,
        @NotNull(message = "numberOfQuestions is required") @Min(1) @Max(50) Integer numberOfQuestions,
        @NotNull(message = "mode is required") InterviewMode mode,
        /** Plain text extracted from the uploaded resume; only used when category == RESUME. */
        String resumeText) {
}
