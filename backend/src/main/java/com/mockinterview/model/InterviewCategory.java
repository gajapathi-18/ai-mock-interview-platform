package com.mockinterview.model;

public enum InterviewCategory {
    JAVA("Java"),
    PYTHON("Python"),
    SQL("SQL"),
    DSA("Data Structures & Algorithms"),
    OOP("OOP"),
    SPRING_BOOT("Spring Boot"),
    REACT("React"),
    HTML_CSS("HTML & CSS"),
    JAVASCRIPT("JavaScript"),
    HR("HR Interview"),
    MIXED("Mixed Technical Interview"),
    RESUME("Resume Interview");

    private final String label;

    InterviewCategory(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }
}
