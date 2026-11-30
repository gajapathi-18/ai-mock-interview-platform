package com.mockinterview.dto;

import com.mockinterview.model.Difficulty;
import com.mockinterview.model.InterviewCategory;
import com.mockinterview.model.InterviewMode;
import com.mockinterview.model.SessionStatus;

import java.time.Instant;

public record HistoryItemDTO(
        Long id,
        InterviewCategory category,
        String categoryLabel,
        Difficulty difficulty,
        InterviewMode mode,
        SessionStatus status,
        Instant date,
        Integer score,
        int totalQuestions,
        int answeredCount) {
}
