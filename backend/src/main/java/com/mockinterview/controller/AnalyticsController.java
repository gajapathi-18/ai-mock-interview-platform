package com.mockinterview.controller;

import com.mockinterview.dto.AiInsightsDTO;
import com.mockinterview.dto.AnalyticsDTO;
import com.mockinterview.service.AnalyticsService;
import com.mockinterview.util.ClientIds;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/analytics")
public class AnalyticsController {

    private final AnalyticsService service;

    public AnalyticsController(AnalyticsService service) {
        this.service = service;
    }

    @GetMapping("/performance")
    public AnalyticsDTO performance(@RequestHeader("X-Client-Id") String clientId) {
        return service.performance(ClientIds.require(clientId));
    }

    /** AI performance analysis: weak topics, progress over time, next steps. */
    @GetMapping("/ai-insights")
    public AiInsightsDTO aiInsights(@RequestHeader("X-Client-Id") String clientId) {
        return service.aiInsights(ClientIds.require(clientId));
    }
}
