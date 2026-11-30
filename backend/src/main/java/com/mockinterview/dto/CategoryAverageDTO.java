package com.mockinterview.dto;

import com.mockinterview.model.InterviewCategory;

public record CategoryAverageDTO(InterviewCategory category, String label, double averageScore, long interviews) {
}
