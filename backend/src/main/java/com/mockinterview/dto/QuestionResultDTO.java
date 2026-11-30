package com.mockinterview.dto;

import java.util.List;

public record QuestionResultDTO(
        int index,
        String question,
        String topic,
        String answer,
        int score,
        int technicalScore,
        int clarityScore,
        int conceptScore,
        List<String> correctPoints,
        List<String> missingPoints,
        List<String> suggestions,
        String idealAnswer,
        String followUpQuestion,
        String verdict) {
}
