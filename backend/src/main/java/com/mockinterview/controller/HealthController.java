package com.mockinterview.controller;

import com.mockinterview.service.GeminiClient;
import com.mockinterview.service.GroqClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/health")
public class HealthController {

    private final GeminiClient gemini;
    private final GroqClient groq;

    public HealthController(GeminiClient gemini, GroqClient groq) {
        this.gemini = gemini;
        this.groq = groq;
    }

    /** Never returns the API key - only whether one is configured. */
    @GetMapping
    public Map<String, Object> health() {
        boolean configured = gemini.isConfigured() || groq.isConfigured();
        String model = gemini.isConfigured()
                ? gemini.getModel() + (groq.isConfigured() ? " (Groq fallback enabled)" : "")
                : groq.getModel();
        return Map.of("status", "UP", "aiConfigured", configured, "model", model);
    }
}
