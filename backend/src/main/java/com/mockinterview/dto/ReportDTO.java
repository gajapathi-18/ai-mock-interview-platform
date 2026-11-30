package com.mockinterview.dto;

import com.mockinterview.model.Difficulty;
import com.mockinterview.model.InterviewCategory;
import com.mockinterview.model.InterviewMode;

import java.time.Instant;
import java.util.List;

public record ReportDTO(
        Long sessionId,
        InterviewCategory category,
        String categoryLabel,
        Difficulty difficulty,
        InterviewMode mode,
        Instant date,
        int durationSeconds,
        int totalQuestions,
        int questionsAnswered,
        int overallScore,
        double averageScore,
        String level,
        int technicalScore,
        int clarityScore,
        int conceptScore,
        String summary,
        List<String> strongTopics,
        List<String> weakTopics,
        List<String> studyTopics,
        List<String> improvementPlan,
        List<TopicScoreDTO> topicBreakdown,
        List<QuestionResultDTO> details) {
}
