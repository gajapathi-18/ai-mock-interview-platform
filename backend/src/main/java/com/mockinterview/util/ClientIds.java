package com.mockinterview.util;

import com.mockinterview.exception.BadRequestException;

/** Validates the anonymous client id sent in the X-Client-Id header (no login system). */
public final class ClientIds {

    private ClientIds() {
    }

    public static String require(String clientId) {
        if (clientId == null || clientId.isBlank() || clientId.length() > 64 || !clientId.matches("[A-Za-z0-9_-]+")) {
            throw new BadRequestException("Missing or invalid X-Client-Id header.");
        }
        return clientId;
    }
}
