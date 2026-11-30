package com.mockinterview.model;

import jakarta.persistence.*;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "interview_reports")
public class InterviewReport {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "session_id", nullable = false, unique = true)
    private InterviewSession session;

    /** 0-100 */
    @Column(name = "overall_score", nullable = false)
    private int overallScore;

    /** Average of the per-question scores, 0-10. */
    @Column(name = "average_score", nullable = false)
    private double averageScore;

    @Column(nullable = false, length = 40)
    private String level;

    @Column(name = "technical_score", nullable = false)
    private int technicalScore;

    @Column(name = "clarity_score", nullable = false)
    private int clarityScore;

    @Column(name = "concept_score", nullable = false)
    private int conceptScore;

    @Column(name = "questions_answered", nullable = false)
    private int questionsAnswered;

    @Column(columnDefinition = "TEXT")
    private String summary;

    @Convert(converter = StringListConverter.class)
    @Column(name = "strong_topics", columnDefinition = "TEXT")
    private List<String> strongTopics = new ArrayList<>();

    @Convert(converter = StringListConverter.class)
    @Column(name = "weak_topics", columnDefinition = "TEXT")
    private List<String> weakTopics = new ArrayList<>();

    @Convert(converter = StringListConverter.class)
    @Column(name = "study_topics", columnDefinition = "TEXT")
    private List<String> studyTopics = new ArrayList<>();

    @Convert(converter = StringListConverter.class)
    @Column(name = "improvement_plan", columnDefinition = "TEXT")
    private List<String> improvementPlan = new ArrayList<>();

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    public Long getId() { return id; }
    public InterviewSession getSession() { return session; }
    public void setSession(InterviewSession session) { this.session = session; }
    public int getOverallScore() { return overallScore; }
    public void setOverallScore(int overallScore) { this.overallScore = overallScore; }
    public double getAverageScore() { return averageScore; }
    public void setAverageScore(double averageScore) { this.averageScore = averageScore; }
    public String getLevel() { return level; }
    public void setLevel(String level) { this.level = level; }
    public int getTechnicalScore() { return technicalScore; }
    public void setTechnicalScore(int technicalScore) { this.technicalScore = technicalScore; }
    public int getClarityScore() { return clarityScore; }
    public void setClarityScore(int clarityScore) { this.clarityScore = clarityScore; }
    public int getConceptScore() { return conceptScore; }
    public void setConceptScore(int conceptScore) { this.conceptScore = conceptScore; }
    public int getQuestionsAnswered() { return questionsAnswered; }
    public void setQuestionsAnswered(int questionsAnswered) { this.questionsAnswered = questionsAnswered; }
    public String getSummary() { return summary; }
    public void setSummary(String summary) { this.summary = summary; }
    public List<String> getStrongTopics() { return strongTopics; }
    public void setStrongTopics(List<String> strongTopics) { this.strongTopics = strongTopics; }
    public List<String> getWeakTopics() { return weakTopics; }
    public void setWeakTopics(List<String> weakTopics) { this.weakTopics = weakTopics; }
    public List<String> getStudyTopics() { return studyTopics; }
    public void setStudyTopics(List<String> studyTopics) { this.studyTopics = studyTopics; }
    public List<String> getImprovementPlan() { return improvementPlan; }
    public void setImprovementPlan(List<String> improvementPlan) { this.improvementPlan = improvementPlan; }
    public Instant getCreatedAt() { return createdAt; }
}
