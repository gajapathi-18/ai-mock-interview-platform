package com.mockinterview.controller;

import com.mockinterview.service.GeminiClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/health")
public class HealthController {

    private final GeminiClient gemini;

    public HealthController(GeminiClient gemini) {
        this.gemini = gemini;
    }

    /** Never returns the API key - only whether one is configured. */
    @GetMapping
    public Map<String, Object> health() {
        return Map.of("status", "UP", "aiConfigured", gemini.isConfigured(), "model", gemini.getModel());
    }
}
