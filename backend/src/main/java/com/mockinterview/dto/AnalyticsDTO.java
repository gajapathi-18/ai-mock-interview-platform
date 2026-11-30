package com.mockinterview.dto;

import java.util.List;

public record AnalyticsDTO(
        int totalCompleted,
        double averageScore,
        Double improvementDelta,
        List<TrendPointDTO> trend,
        List<CategoryAverageDTO> categoryAverages,
        List<TopicStat> frequentWeakTopics,
        List<TopicStat> strongTopics,
        RecommendationDTO recommendedNext) {
}
