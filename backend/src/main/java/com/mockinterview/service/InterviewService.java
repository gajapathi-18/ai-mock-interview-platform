package com.mockinterview.service;

import com.mockinterview.dto.*;
import com.mockinterview.exception.BadRequestException;
import com.mockinterview.exception.ConflictException;
import com.mockinterview.exception.ResourceNotFoundException;
import com.mockinterview.model.*;
import com.mockinterview.repository.InterviewSessionRepository;
import com.mockinterview.service.AiInterviewService.EvaluationResult;
import com.mockinterview.service.AiInterviewService.GeneratedQuestion;
import com.mockinterview.service.AiInterviewService.ReportInsights;
import com.mockinterview.util.Texts;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.ToIntFunction;
import java.util.stream.Collectors;

@Service
@Transactional
public class InterviewService {

    private static final Set<Integer> ALLOWED_QUESTION_COUNTS = Set.of(5, 10, 15);

    private final InterviewSessionRepository sessions;
    private final AiInterviewService ai;
    private final InterviewMapper mapper;

    public InterviewService(InterviewSessionRepository sessions, AiInterviewService ai, InterviewMapper mapper) {
        this.sessions = sessions;
        this.ai = ai;
        this.mapper = mapper;
    }

    /** Creates a session and asks Gemini for the first question. */
    public InterviewDTO start(String clientId, CreateInterviewRequest req) {
        if (!ALLOWED_QUESTION_COUNTS.contains(req.numberOfQuestions())) {
            throw new BadRequestException("numberOfQuestions must be 5, 10 or 15.");
        }
        if (req.category() == InterviewCategory.RESUME) {
            if (req.resumeText() == null || req.resumeText().isBlank()) {
                throw new BadRequestException("resumeText is required when category is RESUME.");
            }
        }
        InterviewSession s = new InterviewSession();
        s.setClientId(clientId);
        s.setCategory(req.category());
        s.setDifficulty(req.difficulty());
        s.setMode(req.mode());
        s.setTotalQuestions(req.numberOfQuestions());
        s.setStatus(SessionStatus.IN_PROGRESS);
        s.setStartedAt(Instant.now());
        if (req.resumeText() != null && !req.resumeText().isBlank()) {
            s.setResumeText(req.resumeText());
        }

        GeneratedQuestion first = ai.generateQuestion(s, 1);
        addQuestion(s, 1, first);
        s = sessions.saveAndFlush(s);
        return mapper.toInterviewDTO(s);
    }

    @Transactional(readOnly = true)
    public InterviewDTO get(String clientId, Long id) {
        return mapper.toInterviewDTO(find(clientId, id));
    }

    /** Answers a side question without updating interview state or the current question. */
    public String askCoach(String clientId, Long id, String message) {
        InterviewSession s = find(clientId, id);
        requireInProgress(s);
        InterviewQuestion current = s.getQuestions().get(s.getQuestions().size() - 1);
        return ai.coach(s, current, message);
    }

    /** Evaluates the answer to a question with Gemini and stores the result. */
    public EvaluationDTO submitAnswer(String clientId, Long id, SubmitAnswerRequest req) {
        InterviewSession s = find(clientId, id);
        requireInProgress(s);
        InterviewQuestion q = s.getQuestions().stream()
                .filter(x -> x.getId().equals(req.questionId()))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Question not found in this interview."));
        if (q.getAnswer() != null) {
            throw new ConflictException("This question has already been answered.");
        }

        String answerText = req.answer().trim();
        EvaluationResult r = ai.evaluateAnswer(s, q, answerText);

        InterviewAnswer a = new InterviewAnswer();
        a.setQuestion(q);
        a.setAnswerText(answerText);
        a.setScore(r.score());
        a.setTechnicalScore(r.technicalScore());
        a.setClarityScore(r.clarityScore());
        a.setConceptScore(r.conceptScore());
        a.setCorrectPoints(r.correctPoints());
        a.setMissingPoints(r.missingPoints());
        a.setSuggestions(r.suggestions());
        a.setIdealAnswer(r.idealAnswer());
        a.setFollowUpQuestion(r.followUpQuestion());
        a.setVerdict(r.verdict());
        q.setAnswer(a);
        sessions.saveAndFlush(s);
        return mapper.toEvaluationDTO(q.getId(), a);
    }

    /** Generates the next question, adapting to the answers given so far. */
    public QuestionDTO next(String clientId, Long id) {
        InterviewSession s = find(clientId, id);
        requireInProgress(s);
        List<InterviewQuestion> qs = s.getQuestions();
        if (qs.size() >= s.getTotalQuestions()) {
            throw new ConflictException("All questions have been asked. Finish the interview to see your report.");
        }
        if (!qs.isEmpty() && qs.get(qs.size() - 1).getAnswer() == null) {
            throw new ConflictException("Please answer the current question first.");
        }
        int number = qs.size() + 1;
        GeneratedQuestion g = ai.generateQuestion(s, number);
        InterviewQuestion q = addQuestion(s, number, g);
        sessions.saveAndFlush(s);
        return mapper.toQuestionDTO(q);
    }

    /** Scores the interview, asks Gemini for insights and stores the report. */
    public ReportDTO complete(String clientId, Long id) {
        InterviewSession s = find(clientId, id);
        if (s.getStatus() == SessionStatus.COMPLETED && s.getReport() != null) {
            return mapper.toReportDTO(s);
        }
        List<InterviewQuestion> answered = s.getQuestions().stream().filter(q -> q.getAnswer() != null).toList();
        if (answered.isEmpty()) {
            throw new BadRequestException("Answer at least one question before finishing the interview.");
        }

        double average = answered.stream().mapToInt(q -> q.getAnswer().getScore()).average().orElse(0);
        int overall = (int) Math.round(average * 10);

        Map<String, Double> topicAvg = answered.stream().collect(Collectors.groupingBy(
                InterviewQuestion::getTopic, LinkedHashMap::new, Collectors.averagingInt(q -> q.getAnswer().getScore())));
        List<String> strong = topicAvg.entrySet().stream()
                .filter(e -> e.getValue() >= TopicStats.STRONG)
                .sorted(Map.Entry.<String, Double>comparingByValue().reversed())
                .limit(5).map(Map.Entry::getKey).collect(Collectors.toCollection(ArrayList::new));
        List<String> weak = topicAvg.entrySet().stream()
                .filter(e -> e.getValue() < TopicStats.STRONG)
                .sorted(Map.Entry.comparingByValue())
                .limit(5).map(Map.Entry::getKey).collect(Collectors.toCollection(ArrayList::new));

        ReportInsights insights = ai.generateReportInsights(s, answered, average, strong, weak);

        InterviewReport report = new InterviewReport();
        report.setSession(s);
        report.setOverallScore(overall);
        report.setAverageScore(TopicStats.round1(average));
        report.setLevel(levelFor(overall));
        report.setTechnicalScore(percent(answered, InterviewAnswer::getTechnicalScore));
        report.setClarityScore(percent(answered, InterviewAnswer::getClarityScore));
        report.setConceptScore(percent(answered, InterviewAnswer::getConceptScore));
        report.setQuestionsAnswered(answered.size());
        report.setSummary(insights.summary());
        report.setStrongTopics(strong);
        report.setWeakTopics(weak);
        report.setStudyTopics(insights.studyTopics());
        report.setImprovementPlan(insights.improvementPlan());

        Instant now = Instant.now();
        s.setReport(report);
        s.setOverallScore(overall);
        s.setStatus(SessionStatus.COMPLETED);
        s.setCompletedAt(now);
        s.setDurationSeconds((int) Math.max(0, Duration.between(s.getStartedAt(), now).getSeconds()));
        sessions.saveAndFlush(s);
        return mapper.toReportDTO(s);
    }

    @Transactional(readOnly = true)
    public ReportDTO report(String clientId, Long id) {
        InterviewSession s = find(clientId, id);
        if (s.getStatus() != SessionStatus.COMPLETED || s.getReport() == null) {
            throw new ConflictException("This interview has not been completed yet.");
        }
        return mapper.toReportDTO(s);
    }

    @Transactional(readOnly = true)
    public List<HistoryItemDTO> history(String clientId) {
        return sessions.findByClientIdOrderByStartedAtDesc(clientId).stream().map(mapper::toHistoryItem).toList();
    }

    public void delete(String clientId, Long id) {
        sessions.delete(find(clientId, id));
    }

    public void deleteAll(String clientId) {
        sessions.deleteAll(sessions.findByClientIdOrderByStartedAtDesc(clientId));
    }

    // ------------------------------------------------------------------ helpers

    private InterviewSession find(String clientId, Long id) {
        return sessions.findByIdAndClientId(id, clientId)
                .orElseThrow(() -> new ResourceNotFoundException("Interview session not found."));
    }

    private void requireInProgress(InterviewSession s) {
        if (s.getStatus() != SessionStatus.IN_PROGRESS) {
            throw new ConflictException("This interview is already completed.");
        }
    }

    private InterviewQuestion addQuestion(InterviewSession s, int order, GeneratedQuestion g) {
        InterviewQuestion q = new InterviewQuestion();
        q.setOrderIndex(order);
        q.setQuestionText(g.text());
        q.setTopic(Texts.truncate(g.topic(), 110));
        s.addQuestion(q);
        return q;
    }

    private static int percent(List<InterviewQuestion> answered, ToIntFunction<InterviewAnswer> field) {
        double avg = answered.stream().mapToInt(q -> field.applyAsInt(q.getAnswer())).average().orElse(0);
        return (int) Math.round(avg * 10);
    }

    private static String levelFor(int overall) {
        if (overall >= 90) return "Excellent";
        if (overall >= 75) return "Strong";
        if (overall >= 60) return "Good";
        if (overall >= 40) return "Developing";
        return "Needs Improvement";
    }
}
