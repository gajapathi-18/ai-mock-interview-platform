package com.mockinterview.dto;

import com.mockinterview.model.Difficulty;
import com.mockinterview.model.InterviewCategory;
import com.mockinterview.model.InterviewMode;
import com.mockinterview.model.SessionStatus;

import java.time.Instant;

public record InterviewDTO(
        Long id,
        InterviewCategory category,
        String categoryLabel,
        Difficulty difficulty,
        InterviewMode mode,
        int totalQuestions,
        int answeredCount,
        SessionStatus status,
        Instant startedAt,
        long elapsedSeconds,
        int timeLimitSeconds,
        Integer overallScore,
        QuestionDTO currentQuestion) {
}
