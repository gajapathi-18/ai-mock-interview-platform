package com.mockinterview.service;

import com.mockinterview.dto.*;
import com.mockinterview.exception.BadRequestException;
import com.mockinterview.model.Difficulty;
import com.mockinterview.model.InterviewCategory;
import com.mockinterview.model.InterviewSession;
import com.mockinterview.model.SessionStatus;
import com.mockinterview.repository.InterviewAnswerRepository;
import com.mockinterview.repository.InterviewSessionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class AnalyticsService {

    private final InterviewSessionRepository sessions;
    private final InterviewAnswerRepository answers;
    private final AiInterviewService ai;

    public AnalyticsService(InterviewSessionRepository sessions, InterviewAnswerRepository answers, AiInterviewService ai) {
        this.sessions = sessions;
        this.answers = answers;
        this.ai = ai;
    }

    /** Numbers computed from the database (no AI call). */
    public AnalyticsDTO performance(String clientId) {
        List<InterviewSession> oldestFirst = completedOldestFirst(clientId);
        double average = oldestFirst.stream().mapToInt(InterviewSession::getOverallScore).average().orElse(0);

        Double delta = null;
        if (oldestFirst.size() >= 2) {
            int half = oldestFirst.size() / 2;
            double first = oldestFirst.subList(0, half).stream().mapToInt(InterviewSession::getOverallScore).average().orElse(0);
            double second = oldestFirst.subList(half, oldestFirst.size()).stream().mapToInt(InterviewSession::getOverallScore).average().orElse(0);
            delta = TopicStats.round1(second - first);
        }

        int from = Math.max(0, oldestFirst.size() - 30);
        List<TrendPointDTO> trend = oldestFirst.subList(from, oldestFirst.size()).stream()
                .map(s -> new TrendPointDTO(s.getId(), s.getCompletedAt(), s.getOverallScore(), s.getCategory().getLabel()))
                .toList();

        List<CategoryAverageDTO> categories = categoryAverages(clientId);
        List<TopicStat> topics = answers.topicStats(clientId, SessionStatus.COMPLETED);

        List<TopicStat> frequentWeak = topics.stream()
                .filter(t -> t.avgScore() != null && t.avgScore() < TopicStats.STRONG)
                .sorted((a, b) -> {
                    int c = Long.compare(b.count(), a.count());
                    return c != 0 ? c : Double.compare(a.avgScore(), b.avgScore());
                })
                .limit(8)
                .map(t -> new TopicStat(t.topic(), TopicStats.round1(t.avgScore()), t.count()))
                .toList();

        return new AnalyticsDTO(oldestFirst.size(), TopicStats.round1(average), delta, trend, categories, frequentWeak,
                TopicStats.strongest(topics, 8), recommend(categories));
    }

    /** Asks Gemini to analyse the learner's history and suggest what to do next. */
    public AiInsightsDTO aiInsights(String clientId) {
        AnalyticsDTO data = performance(clientId);
        if (data.totalCompleted() == 0) {
            throw new BadRequestException("Complete at least one interview to get AI insights.");
        }
        StringBuilder d = new StringBuilder();
        d.append("Completed interviews: ").append(data.totalCompleted()).append('\n');
        d.append("Average overall score: ").append(data.averageScore()).append(" out of 100\n");
        if (data.improvementDelta() != null) {
            d.append("Change between earlier and recent interviews: ").append(data.improvementDelta()).append(" points\n");
        }
        d.append("Score trend (oldest to newest): ")
                .append(data.trend().stream().map(t -> t.categoryLabel() + " " + t.score()).collect(Collectors.joining(", ")))
                .append('\n');
        d.append("Average score by category (out of 100): ")
                .append(data.categoryAverages().stream()
                        .map(c -> c.label() + " " + c.averageScore() + " (" + c.interviews() + " interviews)")
                        .collect(Collectors.joining(", ")))
                .append('\n');
        d.append("Topics that often score low (out of 10): ")
                .append(data.frequentWeakTopics().isEmpty() ? "none"
                        : data.frequentWeakTopics().stream().map(t -> t.topic() + " " + t.avgScore()).collect(Collectors.joining(", ")))
                .append('\n');
        d.append("Strongest topics (out of 10): ")
                .append(data.strongTopics().isEmpty() ? "none yet"
                        : data.strongTopics().stream().map(t -> t.topic() + " " + t.avgScore()).collect(Collectors.joining(", ")))
                .append('\n');
        return ai.generateAnalyticsInsights(d.toString());
    }

    // ------------------------------------------------------------------ helpers

    private List<InterviewSession> completedOldestFirst(String clientId) {
        List<InterviewSession> list = new ArrayList<>(
                sessions.findByClientIdAndStatusOrderByCompletedAtDesc(clientId, SessionStatus.COMPLETED));
        Collections.reverse(list);
        return list;
    }

    private List<CategoryAverageDTO> categoryAverages(String clientId) {
        return sessions.categoryStats(clientId, SessionStatus.COMPLETED).stream()
                .map(c -> new CategoryAverageDTO(c.category(), c.category().getLabel(),
                        TopicStats.round1(c.avgScore() == null ? 0 : c.avgScore()), c.count() == null ? 0 : c.count()))
                .sorted(Comparator.comparingDouble(CategoryAverageDTO::averageScore))
                .toList();
    }

    private RecommendationDTO recommend(List<CategoryAverageDTO> categories) {
        if (categories.isEmpty()) {
            return new RecommendationDTO(InterviewCategory.JAVA, InterviewCategory.JAVA.getLabel(), Difficulty.BEGINNER,
                    "You have no completed interviews yet. A short Java warm-up is a good place to start.");
        }
        CategoryAverageDTO lowest = categories.get(0); // sorted ascending
        if (lowest.averageScore() < 75) {
            Difficulty d = lowest.averageScore() < 50 ? Difficulty.BEGINNER : Difficulty.INTERMEDIATE;
            return new RecommendationDTO(lowest.category(), lowest.label(), d,
                    "Your lowest category average is " + lowest.averageScore() + " out of 100. Practising it again is the fastest way to improve.");
        }
        Set<InterviewCategory> tried = categories.stream().map(CategoryAverageDTO::category).collect(Collectors.toSet());
        for (InterviewCategory c : InterviewCategory.values()) {
            if (!tried.contains(c)) {
                return new RecommendationDTO(c, c.getLabel(), Difficulty.BEGINNER,
                        "You are scoring well in what you have tried. " + c.getLabel() + " is something you have not practised yet.");
            }
        }
        return new RecommendationDTO(lowest.category(), lowest.label(), Difficulty.ADVANCED,
                "You are doing well everywhere. Raise the difficulty in " + lowest.label() + ", your relatively weakest area.");
    }
}
