package com.mockinterview.dto;

/** Average score (0-10) for one topic inside a single interview. */
public record TopicScoreDTO(String topic, double score) {
}
