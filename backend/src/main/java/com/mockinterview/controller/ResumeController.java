package com.mockinterview.controller;

import com.mockinterview.dto.ResumeParseDTO;
import com.mockinterview.service.ResumeParserService;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

/**
 * Accepts a PDF resume upload, extracts its text with PDFBox, and returns the
 * plain text to the frontend. The frontend then includes that text in the
 * normal POST /api/interviews body (as resumeText) to start the resume interview.
 */
@RestController
@RequestMapping("/api/resume")
public class ResumeController {

    private final ResumeParserService parser;

    public ResumeController(ResumeParserService parser) {
        this.parser = parser;
    }

    @PostMapping(value = "/parse", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResumeParseDTO parse(@RequestParam("file") MultipartFile file) {
        String text = parser.extractText(file);
        return new ResumeParseDTO(text, text.length());
    }
}
