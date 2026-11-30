package com.mockinterview.dto;

import com.mockinterview.model.Difficulty;
import com.mockinterview.model.InterviewCategory;

public record RecommendationDTO(InterviewCategory category, String label, Difficulty difficulty, String reason) {
}
