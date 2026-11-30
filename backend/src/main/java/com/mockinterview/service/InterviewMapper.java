package com.mockinterview.service;

import com.mockinterview.dto.*;
import com.mockinterview.model.*;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/** Converts entities to DTOs. Must be called inside a transaction (lazy associations). */
@Component
public class InterviewMapper {

    /** Time allowed per question; the live-interview countdown is totalQuestions x this value. */
    public static final int SECONDS_PER_QUESTION = 180;

    public InterviewDTO toInterviewDTO(InterviewSession s) {
        List<InterviewQuestion> qs = s.getQuestions();
        QuestionDTO current = qs.isEmpty() ? null : toQuestionDTO(qs.get(qs.size() - 1));
        Instant end = s.getCompletedAt() != null ? s.getCompletedAt() : Instant.now();
        long elapsed = Math.max(0, Duration.between(s.getStartedAt(), end).getSeconds());
        return new InterviewDTO(s.getId(), s.getCategory(), s.getCategory().getLabel(), s.getDifficulty(), s.getMode(),
                s.getTotalQuestions(), answeredCount(s), s.getStatus(), s.getStartedAt(), elapsed,
                s.getTotalQuestions() * SECONDS_PER_QUESTION, s.getOverallScore(), current);
    }

    public QuestionDTO toQuestionDTO(InterviewQuestion q) {
        InterviewAnswer a = q.getAnswer();
        return new QuestionDTO(q.getId(), q.getOrderIndex(), q.getQuestionText(), q.getTopic(), a != null,
                a != null ? a.getAnswerText() : null,
                a != null ? toEvaluationDTO(q.getId(), a) : null);
    }

    public EvaluationDTO toEvaluationDTO(Long questionId, InterviewAnswer a) {
        return new EvaluationDTO(questionId, a.getScore(), a.getTechnicalScore(), a.getClarityScore(), a.getConceptScore(),
                a.getCorrectPoints(), a.getMissingPoints(), a.getSuggestions(), a.getIdealAnswer(),
                a.getFollowUpQuestion(), a.getVerdict());
    }

    public HistoryItemDTO toHistoryItem(InterviewSession s) {
        Instant date = s.getCompletedAt() != null ? s.getCompletedAt() : s.getStartedAt();
        return new HistoryItemDTO(s.getId(), s.getCategory(), s.getCategory().getLabel(), s.getDifficulty(), s.getMode(),
                s.getStatus(), date, s.getOverallScore(), s.getTotalQuestions(), answeredCount(s));
    }

    public ReportDTO toReportDTO(InterviewSession s) {
        InterviewReport r = s.getReport();
        List<InterviewQuestion> answered = s.getQuestions().stream().filter(q -> q.getAnswer() != null).toList();

        List<QuestionResultDTO> details = answered.stream().map(q -> {
            InterviewAnswer a = q.getAnswer();
            return new QuestionResultDTO(q.getOrderIndex(), q.getQuestionText(), q.getTopic(), a.getAnswerText(),
                    a.getScore(), a.getTechnicalScore(), a.getClarityScore(), a.getConceptScore(),
                    a.getCorrectPoints(), a.getMissingPoints(), a.getSuggestions(), a.getIdealAnswer(),
                    a.getFollowUpQuestion(), a.getVerdict());
        }).toList();

        Map<String, Double> byTopic = answered.stream().collect(Collectors.groupingBy(
                InterviewQuestion::getTopic, LinkedHashMap::new, Collectors.averagingInt(q -> q.getAnswer().getScore())));
        List<TopicScoreDTO> breakdown = byTopic.entrySet().stream()
                .map(e -> new TopicScoreDTO(e.getKey(), TopicStats.round1(e.getValue())))
                .toList();

        Instant date = s.getCompletedAt() != null ? s.getCompletedAt() : s.getStartedAt();
        return new ReportDTO(s.getId(), s.getCategory(), s.getCategory().getLabel(), s.getDifficulty(), s.getMode(), date,
                s.getDurationSeconds() == null ? 0 : s.getDurationSeconds(), s.getTotalQuestions(),
                r.getQuestionsAnswered(), r.getOverallScore(), TopicStats.round1(r.getAverageScore()), r.getLevel(),
                r.getTechnicalScore(), r.getClarityScore(), r.getConceptScore(), r.getSummary(),
                r.getStrongTopics(), r.getWeakTopics(), r.getStudyTopics(), r.getImprovementPlan(), breakdown, details);
    }

    private int answeredCount(InterviewSession s) {
        return (int) s.getQuestions().stream().filter(q -> q.getAnswer() != null).count();
    }
}
