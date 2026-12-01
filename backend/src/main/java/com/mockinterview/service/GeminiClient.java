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
                    "The Gemini API key is not configured. Set GEMINI_API_KEY in the root .env when using Docker, or backend/.env when running locally, then restart the backend.",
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
                String detail = providerErrorMessage(e.getResponseBodyAsString());
                log.warn("Gemini HTTP {} (attempt {}/{}): {}", status, attempt + 1, maxRetries + 1, detail);
                last = mapHttpError(status, detail);
                if (status != 429 && status < 500) {
                    throw last; // 4xx other than 429 will not succeed on retry
                }
                if (status == 429 && isQuotaExhausted(detail)) {
                    throw last; // Account quota will not recover by retrying this request.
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

    private String providerErrorMessage(String responseBody) {
        if (responseBody == null || responseBody.isBlank()) return "No error details were returned.";
        try {
            String message = mapper.readTree(responseBody).path("error").path("message").asText("").trim();
            if (!message.isBlank()) return truncate(message, 400);
        } catch (JsonProcessingException ignored) {
            // Keep a short response excerpt for unexpected non-JSON provider errors.
        }
        return truncate(responseBody.replaceAll("\\s+", " ").trim(), 400);
    }

    private static String truncate(String value, int maxLength) {
        return value.length() <= maxLength ? value : value.substring(0, maxLength) + "…";
    }

    private static boolean isQuotaExhausted(String detail) {
        String normalized = detail.toLowerCase(java.util.Locale.ROOT);
        return normalized.contains("quota exceeded")
                || normalized.contains("exceeded your current quota")
                || normalized.contains("quota limit");
    }

    private AiServiceException mapHttpError(int status, String detail) {
        return switch (status) {
            case 400 -> new AiServiceException("Gemini rejected the request (HTTP 400): " + detail, HttpStatus.BAD_GATEWAY);
            case 401, 403 -> new AiServiceException("Gemini denied the request (HTTP " + status + "): " + detail, HttpStatus.BAD_GATEWAY);
            case 404 -> new AiServiceException(
                    "Gemini could not find or access model '" + model + "'. Check GEMINI_MODEL in the active environment file and confirm the model is available to the key's Google AI Studio project. Provider detail: " + detail,
                    HttpStatus.BAD_GATEWAY);
            case 429 -> new AiServiceException(
                    (isQuotaExhausted(detail)
                            ? "Gemini quota is exhausted. Wait for the quota to reset, enable billing/increase quota, or configure GROQ_API_KEY as a fallback. Provider detail: "
                            : "Gemini rate limit reached; wait briefly and retry. Provider detail: ") + detail,
                    HttpStatus.TOO_MANY_REQUESTS);
            default -> new AiServiceException("The Gemini service returned HTTP " + status + ": " + detail, HttpStatus.BAD_GATEWAY);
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
