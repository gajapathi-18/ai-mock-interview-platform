package com.mockinterview.util;

public final class Texts {

    private Texts() {
    }

    public static String truncate(String value, int max) {
        if (value == null) {
            return "";
        }
        String v = value.trim();
        return v.length() <= max ? v : v.substring(0, Math.max(0, max - 3)).trim() + "...";
    }

    public static String oneLine(String value) {
        return value == null ? "" : value.replaceAll("\\s+", " ").trim();
    }

    /** Lower-cases and strips punctuation so near-identical questions can be compared. */
    public static String normalize(String value) {
        return value == null ? "" : value.toLowerCase().replaceAll("[^a-z0-9 ]", " ").replaceAll("\\s+", " ").trim();
    }
}
