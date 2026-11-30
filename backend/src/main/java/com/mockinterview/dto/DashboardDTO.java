package com.mockinterview.dto;

import java.util.List;

public record DashboardDTO(
        int totalCompleted,
        double averageScore,
        int bestScore,
        int totalQuestionsAnswered,
        List<HistoryItemDTO> recentSessions,
        List<TrendPointDTO> performanceTrend,
        List<TopicStat> weakestTopics,
        List<TopicStat> strongestTopics) {
}
