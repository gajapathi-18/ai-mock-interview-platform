package com.mockinterview.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.mockinterview.exception.AiServiceException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

import java.util.List;
import java.util.Map;

/**
 * Thin wrapper around the Gemini REST API (generateContent).
 * The API key lives only on the server (GEMINI_API_KEY) and is never sent to the browser.
 */
@Component
public class GeminiClient {

    private static final Logger log = LoggerFactory.getLogger(GeminiClient.class);

    private final RestClient restClient;
    private final ObjectMapper mapper;
    private final String apiKey;
    private final String model;
    private final int maxRetries;

    public GeminiClient(ObjectMapper mapper,
                        @Value("${gemini.api-key:}") String apiKey,
                        @Value("${gemini.model}") String model,
                        @Value("${gemini.base-url}") String baseUrl,
                        @Value("${gemini.timeout-seconds:90}") int timeoutSeconds,
                        @Value("${gemini.max-retries:2}") int maxRetries) {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(10_000);
        factory.setReadTimeout(timeoutSeconds * 1000);
        this.restClient = RestClient.builder().baseUrl(baseUrl).requestFactory(factory).build();
        this.mapper = mapper;
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.model = model;
        this.maxRetries = Math.max(0, maxRetries);
    }

    public boolean isConfigured() {
        return !apiKey.isBlank() && !apiKey.startsWith("your_");
    }

    public String getModel() {
        return model;
    }

    /**
     * Sends a prompt and returns the model's reply parsed as a JSON object.
     * Retries on rate limits, 5xx errors, timeouts and unparsable output.
     */
    public JsonNode generateJson(String systemInstruction, String prompt, double temperature) {
        if (!isConfigured()) {
            throw new AiServiceException(
                    "The Gemini API key is not configured on the server. Set GEMINI_API_KEY in backend/.env and restart the backend.",
                    HttpStatus.SERVICE_UNAVAILABLE);
        }

        Map<String, Object> body = Map.of(
                "systemInstruction", Map.of("parts", List.of(Map.of("text", systemInstruction))),
                "contents", List.of(Map.of("role", "user", "parts", List.of(Map.of("text", prompt)))),
                "generationConfig", Map.of("temperature", temperature, "responseMimeType", "application/json"));

        AiServiceException last = new AiServiceException("The AI service failed to respond.", HttpStatus.BAD_GATEWAY);
        for (int attempt = 0; attempt <= maxRetries; attempt++) {
            try {
                String raw = restClient.post()
                        .uri("/models/{model}:generateContent", model)
                        .header("x-goog-api-key", apiKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(body)
                        .retrieve()
                        .body(String.class);
                return parseResponse(raw);
            } catch (RestClientResponseException e) {
                int status = e.getStatusCode().value();
                log.warn("Gemini HTTP {} (attempt {}/{})", status, attempt + 1, maxRetries + 1);
                last = mapHttpError(status);
                if (status != 429 && status < 500) {
                    throw last; // 4xx other than 429 will not succeed on retry
                }
            } catch (ResourceAccessException e) {
                log.warn("Gemini network error (attempt {}/{}): {}", attempt + 1, maxRetries + 1, e.getMessage());
                last = new AiServiceException(
                        "Could not reach the Gemini API (network error or timeout). Please try again.", HttpStatus.BAD_GATEWAY);
            } catch (RestClientException e) {
                log.warn("Gemini client error (attempt {}/{}): {}", attempt + 1, maxRetries + 1, e.getMessage());
                last = new AiServiceException("Unexpected error while calling the Gemini API.", HttpStatus.BAD_GATEWAY);
            } catch (AiServiceException e) {
                log.warn("Gemini output problem (attempt {}/{}): {}", attempt + 1, maxRetries + 1, e.getMessage());
                last = e;
            }
            if (attempt < maxRetries) {
                sleep(1200L * (attempt + 1));
            }
        }
        throw last;
    }

    private JsonNode parseResponse(String raw) {
        try {
            JsonNode root = mapper.readTree(raw);
            StringBuilder text = new StringBuilder();
            for (JsonNode part : root.path("candidates").path(0).path("content").path("parts")) {
                text.append(part.path("text").asText(""));
            }
            if (text.toString().isBlank()) {
                String block = root.path("promptFeedback").path("blockReason").asText("");
                throw new AiServiceException(
                        block.isBlank() ? "Gemini returned an empty response." : "Gemini blocked this request (" + block + ").",
                        HttpStatus.BAD_GATEWAY);
            }
            JsonNode json = mapper.readTree(stripFences(text.toString()));
            if (json.isArray() && json.size() > 0) {
                json = json.get(0);
            }
            if (!json.isObject()) {
                throw new AiServiceException("Gemini returned an unexpected JSON shape.", HttpStatus.BAD_GATEWAY);
            }
            return json;
        } catch (JsonProcessingException e) {
            throw new AiServiceException("Gemini returned a response that was not valid JSON.", HttpStatus.BAD_GATEWAY);
        }
    }

    private static String stripFences(String text) {
        String t = text.trim();
        if (t.startsWith("```")) {
            int firstNewline = t.indexOf('\n');
            t = firstNewline >= 0 ? t.substring(firstNewline + 1) : t.substring(3);
            if (t.endsWith("```")) {
                t = t.substring(0, t.length() - 3);
            }
        }
        return t.trim();
    }

    private static AiServiceException mapHttpError(int status) {
        return switch (status) {
            case 400 -> new AiServiceException("Gemini rejected the request (400). Check GEMINI_MODEL and your API key.", HttpStatus.BAD_GATEWAY);
            case 401, 403 -> new AiServiceException("The Gemini API key is invalid or does not have permission.", HttpStatus.BAD_GATEWAY);
            case 404 -> new AiServiceException(
                    "Gemini could not find the configured model or this API key cannot access it. Check GEMINI_MODEL in backend/.env and confirm the model is available to the key's Google AI Studio project.",
                    HttpStatus.BAD_GATEWAY);
            case 429 -> new AiServiceException("Gemini rate limit reached. Please wait a few seconds and try again.", HttpStatus.TOO_MANY_REQUESTS);
            default -> new AiServiceException("The Gemini service had a problem (HTTP " + status + "). Please try again.", HttpStatus.BAD_GATEWAY);
        };
    }

    private static void sleep(long millis) {
        try {
            Thread.sleep(millis);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}
