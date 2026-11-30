package com.mockinterview.service;

import com.mockinterview.dto.DashboardDTO;
import com.mockinterview.dto.HistoryItemDTO;
import com.mockinterview.dto.TopicStat;
import com.mockinterview.dto.TrendPointDTO;
import com.mockinterview.model.InterviewSession;
import com.mockinterview.model.SessionStatus;
import com.mockinterview.repository.InterviewAnswerRepository;
import com.mockinterview.repository.InterviewSessionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class DashboardService {

    private final InterviewSessionRepository sessions;
    private final InterviewAnswerRepository answers;
    private final InterviewMapper mapper;

    public DashboardService(InterviewSessionRepository sessions, InterviewAnswerRepository answers, InterviewMapper mapper) {
        this.sessions = sessions;
        this.answers = answers;
        this.mapper = mapper;
    }

    public DashboardDTO stats(String clientId) {
        List<InterviewSession> completed =
                sessions.findByClientIdAndStatusOrderByCompletedAtDesc(clientId, SessionStatus.COMPLETED);

        double average = completed.stream().mapToInt(InterviewSession::getOverallScore).average().orElse(0);
        int best = completed.stream().mapToInt(InterviewSession::getOverallScore).max().orElse(0);
        long answeredTotal = answers.countAnswers(clientId, SessionStatus.COMPLETED);

        List<HistoryItemDTO> recent = sessions.findTop5ByClientIdOrderByStartedAtDesc(clientId).stream()
                .map(mapper::toHistoryItem).toList();

        List<InterviewSession> oldestFirst = new ArrayList<>(completed);
        Collections.reverse(oldestFirst);
        int from = Math.max(0, oldestFirst.size() - 12);
        List<TrendPointDTO> trend = oldestFirst.subList(from, oldestFirst.size()).stream()
                .map(s -> new TrendPointDTO(s.getId(), s.getCompletedAt(), s.getOverallScore(), s.getCategory().getLabel()))
                .toList();

        List<TopicStat> topics = answers.topicStats(clientId, SessionStatus.COMPLETED);

        return new DashboardDTO(completed.size(), TopicStats.round1(average), best, (int) answeredTotal, recent, trend,
                TopicStats.weakest(topics, 5), TopicStats.strongest(topics, 5));
    }
}
