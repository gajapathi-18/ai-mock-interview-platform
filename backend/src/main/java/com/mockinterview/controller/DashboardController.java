package com.mockinterview.controller;

import com.mockinterview.dto.DashboardDTO;
import com.mockinterview.service.DashboardService;
import com.mockinterview.util.ClientIds;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final DashboardService service;

    public DashboardController(DashboardService service) {
        this.service = service;
    }

    @GetMapping("/stats")
    public DashboardDTO stats(@RequestHeader("X-Client-Id") String clientId) {
        return service.stats(ClientIds.require(clientId));
    }
}
