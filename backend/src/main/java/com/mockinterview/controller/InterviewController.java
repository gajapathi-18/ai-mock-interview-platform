package com.mockinterview.controller;

import com.mockinterview.dto.*;
import com.mockinterview.service.InterviewService;
import com.mockinterview.util.ClientIds;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/interviews")
public class InterviewController {

    private static final String CLIENT = "X-Client-Id";

    private final InterviewService service;

    public InterviewController(InterviewService service) {
        this.service = service;
    }

    /** Create a session and generate the first question. */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public InterviewDTO create(@RequestHeader(CLIENT) String clientId, @Valid @RequestBody CreateInterviewRequest request) {
        return service.start(ClientIds.require(clientId), request);
    }

    /** Interview history (completed and in-progress), newest first. */
    @GetMapping
    public List<HistoryItemDTO> history(@RequestHeader(CLIENT) String clientId) {
        return service.history(ClientIds.require(clientId));
    }

    @GetMapping("/{id}")
    public InterviewDTO get(@RequestHeader(CLIENT) String clientId, @PathVariable Long id) {
        return service.get(ClientIds.require(clientId), id);
    }

    /** Submit an answer; Gemini evaluates it and returns feedback. */
    @PostMapping("/{id}/answers")
    public EvaluationDTO submitAnswer(@RequestHeader(CLIENT) String clientId, @PathVariable Long id,
                                      @Valid @RequestBody SubmitAnswerRequest request) {
        return service.submitAnswer(ClientIds.require(clientId), id, request);
    }

    /** Generate the next (adaptive) question. */
    @PostMapping("/{id}/next")
    public QuestionDTO next(@RequestHeader(CLIENT) String clientId, @PathVariable Long id) {
        return service.next(ClientIds.require(clientId), id);
    }

    /** Ask the optional interview coach without changing interview progress. */
    @PostMapping("/{id}/coach")
    public CoachResponse coach(@RequestHeader(CLIENT) String clientId, @PathVariable Long id,
                               @Valid @RequestBody CoachRequest request) {
        return new CoachResponse(service.askCoach(ClientIds.require(clientId), id, request.message()));
    }

    /** Finish the interview and generate the report. */
    @PostMapping("/{id}/complete")
    public ReportDTO complete(@RequestHeader(CLIENT) String clientId, @PathVariable Long id) {
        return service.complete(ClientIds.require(clientId), id);
    }

    @GetMapping("/{id}/report")
    public ReportDTO report(@RequestHeader(CLIENT) String clientId, @PathVariable Long id) {
        return service.report(ClientIds.require(clientId), id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@RequestHeader(CLIENT) String clientId, @PathVariable Long id) {
        service.delete(ClientIds.require(clientId), id);
    }

    /** Delete every interview of this anonymous client. */
    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAll(@RequestHeader(CLIENT) String clientId) {
        service.deleteAll(ClientIds.require(clientId));
    }
}
