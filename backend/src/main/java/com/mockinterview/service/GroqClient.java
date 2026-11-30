package com.mockinterview.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.mockinterview.exception.AiServiceException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

import java.util.List;
import java.util.Map;

/** Optional Groq fallback using its OpenAI-compatible chat completions API. */
@Component
public class GroqClient {

    private final RestClient client;
    private final ObjectMapper mapper;
    private final String apiKey;
    private final String model;

    public GroqClient(ObjectMapper mapper,
                      @Value("${groq.api-key:}") String apiKey,
                      @Value("${groq.model:openai/gpt-oss-20b}") String model,
                      @Value("${groq.base-url:https://api.groq.com/openai/v1}") String baseUrl) {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(10_000);
        factory.setReadTimeout(90_000);
        this.client = RestClient.builder().baseUrl(baseUrl).requestFactory(factory).build();
        this.mapper = mapper;
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.model = model;
    }

    public boolean isConfigured() {
        return !apiKey.isBlank() && !apiKey.startsWith("your_");
    }

    public String getModel() {
        return model;
    }

    public JsonNode generateJson(String systemInstruction, String prompt, double temperature) {
        if (!isConfigured()) {
            throw new AiServiceException("Groq fallback is not configured. Set GROQ_API_KEY in your .env file.", HttpStatus.SERVICE_UNAVAILABLE);
        }

        Map<String, Object> body = Map.of(
                "model", model,
                "messages", List.of(
                        Map.of("role", "system", "content", systemInstruction),
                        Map.of("role", "user", "content", prompt)),
                "temperature", Math.max(0.1, Math.min(temperature, 2.0)),
                "max_completion_tokens", 4096,
                "response_format", Map.of("type", "json_object"));

        try {
            String raw = client.post()
                    .uri("/chat/completions")
                    .header("Authorization", "Bearer " + apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(String.class);
            JsonNode root = mapper.readTree(raw);
            String content = root.path("choices").path(0).path("message").path("content").asText("");
            if (content.isBlank()) {
                throw new AiServiceException("Groq returned an empty response.", HttpStatus.BAD_GATEWAY);
            }
            return mapper.readTree(stripFences(content));
        } catch (RestClientResponseException e) {
            int status = e.getStatusCode().value();
            HttpStatus mapped = switch (status) {
                case 401, 403 -> HttpStatus.BAD_GATEWAY;
                case 429 -> HttpStatus.TOO_MANY_REQUESTS;
                case 400, 404 -> HttpStatus.BAD_GATEWAY;
                default -> status >= 500 ? HttpStatus.SERVICE_UNAVAILABLE : HttpStatus.BAD_GATEWAY;
            };
            throw new AiServiceException("Groq fallback request failed (HTTP " + status + "). Check GROQ_API_KEY and GROQ_MODEL.", mapped);
        } catch (RestClientException e) {
            throw new AiServiceException("Could not reach the Groq fallback API. Check your network and try again.", HttpStatus.BAD_GATEWAY);
        } catch (JsonProcessingException e) {
            throw new AiServiceException("Groq returned a response that was not valid JSON.", HttpStatus.BAD_GATEWAY);
        }
    }

    private static String stripFences(String text) {
        String value = text.trim();
        if (value.startsWith("```")) {
            int newline = value.indexOf('\n');
            value = newline >= 0 ? value.substring(newline + 1) : value.substring(3);
            if (value.endsWith("```")) value = value.substring(0, value.length() - 3);
        }
        return value.trim();
    }
}
