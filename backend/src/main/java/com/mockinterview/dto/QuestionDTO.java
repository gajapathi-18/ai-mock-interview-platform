package com.mockinterview.dto;

public record QuestionDTO(
        Long id,
        int index,
        String text,
        String topic,
        boolean answered,
        String answerText,
        EvaluationDTO evaluation) {
}
