package com.mockinterview.dto;

import java.util.List;

public record EvaluationDTO(
        Long questionId,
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
