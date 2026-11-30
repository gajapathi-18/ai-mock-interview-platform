package com.mockinterview.dto;

/** Aggregated topic performance across interviews. avgScore is 0-10. Also used as a JPQL projection. */
public record TopicStat(String topic, Double avgScore, Long count) {
}
