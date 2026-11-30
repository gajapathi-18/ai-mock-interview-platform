package com.mockinterview.dto;

/** Returned by POST /api/resume/parse – carries extracted text back to the browser. */
public record ResumeParseDTO(String text, int charCount) {}
