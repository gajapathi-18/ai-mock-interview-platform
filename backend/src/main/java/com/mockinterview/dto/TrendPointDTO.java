package com.mockinterview.dto;

import java.time.Instant;

public record TrendPointDTO(Long sessionId, Instant date, int score, String categoryLabel) {
}
