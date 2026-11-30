package com.mockinterview.model;

import jakarta.persistence.*;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "interview_answers")
public class InterviewAnswer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "question_id", nullable = false, unique = true)
    private InterviewQuestion question;

    @Column(name = "answer_text", nullable = false, columnDefinition = "TEXT")
    private String answerText;

    /** Overall score 0-10. */
    @Column(nullable = false)
    private int score;

    @Column(name = "technical_score", nullable = false)
    private int technicalScore;

    @Column(name = "clarity_score", nullable = false)
    private int clarityScore;

    @Column(name = "concept_score", nullable = false)
    private int conceptScore;

    @Convert(converter = StringListConverter.class)
    @Column(name = "correct_points", columnDefinition = "TEXT")
    private List<String> correctPoints = new ArrayList<>();

    @Convert(converter = StringListConverter.class)
    @Column(name = "missing_points", columnDefinition = "TEXT")
    private List<String> missingPoints = new ArrayList<>();

    @Convert(converter = StringListConverter.class)
    @Column(columnDefinition = "TEXT")
    private List<String> suggestions = new ArrayList<>();

    @Column(name = "ideal_answer", columnDefinition = "TEXT")
    private String idealAnswer;

    @Column(name = "follow_up_question", columnDefinition = "TEXT")
    private String followUpQuestion;

    @Column(length = 600)
    private String verdict;

    @Column(name = "submitted_at", nullable = false)
    private Instant submittedAt = Instant.now();

    public Long getId() { return id; }
    public InterviewQuestion getQuestion() { return question; }
    public void setQuestion(InterviewQuestion question) { this.question = question; }
    public String getAnswerText() { return answerText; }
    public void setAnswerText(String answerText) { this.answerText = answerText; }
    public int getScore() { return score; }
    public void setScore(int score) { this.score = score; }
    public int getTechnicalScore() { return technicalScore; }
    public void setTechnicalScore(int technicalScore) { this.technicalScore = technicalScore; }
    public int getClarityScore() { return clarityScore; }
    public void setClarityScore(int clarityScore) { this.clarityScore = clarityScore; }
    public int getConceptScore() { return conceptScore; }
    public void setConceptScore(int conceptScore) { this.conceptScore = conceptScore; }
    public List<String> getCorrectPoints() { return correctPoints; }
    public void setCorrectPoints(List<String> correctPoints) { this.correctPoints = correctPoints; }
    public List<String> getMissingPoints() { return missingPoints; }
    public void setMissingPoints(List<String> missingPoints) { this.missingPoints = missingPoints; }
    public List<String> getSuggestions() { return suggestions; }
    public void setSuggestions(List<String> suggestions) { this.suggestions = suggestions; }
    public String getIdealAnswer() { return idealAnswer; }
    public void setIdealAnswer(String idealAnswer) { this.idealAnswer = idealAnswer; }
    public String getFollowUpQuestion() { return followUpQuestion; }
    public void setFollowUpQuestion(String followUpQuestion) { this.followUpQuestion = followUpQuestion; }
    public String getVerdict() { return verdict; }
    public void setVerdict(String verdict) { this.verdict = verdict; }
    public Instant getSubmittedAt() { return submittedAt; }
}
