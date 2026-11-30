package com.mockinterview.service;

import com.mockinterview.dto.TopicStat;

import java.util.List;

/** Shared helpers for strong/weak topic classification. */
public final class TopicStats {

    /** A topic with an average score (0-10) at or above this is a strength. */
    public static final double STRONG = 7.0;

    private TopicStats() {
    }

    public static double round1(double v) {
        return Math.round(v * 10.0) / 10.0;
    }

    public static List<TopicStat> weakest(List<TopicStat> all, int limit) {
        return all.stream()
                .filter(t -> t.avgScore() != null && t.avgScore() < STRONG)
                .sorted((a, b) -> {
                    int c = Double.compare(a.avgScore(), b.avgScore());
                    return c != 0 ? c : Long.compare(b.count(), a.count());
                })
                .limit(limit)
                .map(t -> new TopicStat(t.topic(), round1(t.avgScore()), t.count()))
                .toList();
    }

    public static List<TopicStat> strongest(List<TopicStat> all, int limit) {
        return all.stream()
                .filter(t -> t.avgScore() != null && t.avgScore() >= STRONG)
                .sorted((a, b) -> {
                    int c = Double.compare(b.avgScore(), a.avgScore());
                    return c != 0 ? c : Long.compare(b.count(), a.count());
                })
                .limit(limit)
                .map(t -> new TopicStat(t.topic(), round1(t.avgScore()), t.count()))
                .toList();
    }
}
