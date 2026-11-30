package com.mockinterview.dto;

import com.mockinterview.model.InterviewCategory;

/** JPQL projection: average overall score (0-100) per category. */
public record CategoryStat(InterviewCategory category, Double avgScore, Long count) {
}
