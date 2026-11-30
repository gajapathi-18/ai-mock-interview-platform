package com.mockinterview.dto;

import java.util.List;

public record AiInsightsDTO(
        String summary,
        List<String> frequentWeakTopics,
        List<String> improvementNotes,
        String recommendedNextInterview,
        List<String> studySuggestions) {
}
