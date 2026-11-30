package com.mockinterview.service;

import com.mockinterview.exception.BadRequestException;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;

/**
 * Extracts plain text from an uploaded PDF resume using Apache PDFBox.
 * Keeps the backend dependency light – no external AI calls needed just to read the PDF.
 */
@Service
public class ResumeParserService {

    private static final long MAX_BYTES = 5 * 1024 * 1024; // 5 MB
    private static final int  MIN_CHARS = 100;             // must contain at least some text

    public String extractText(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("No PDF file was uploaded.");
        }
        if (file.getSize() > MAX_BYTES) {
            throw new BadRequestException("Resume PDF must be smaller than 5 MB.");
        }
        String contentType = file.getContentType();
        if (contentType == null || !contentType.equalsIgnoreCase("application/pdf")) {
            throw new BadRequestException("Only PDF files are accepted for resume upload.");
        }

        try (PDDocument doc = Loader.loadPDF(file.getBytes())) {
            PDFTextStripper stripper = new PDFTextStripper();
            String text = stripper.getText(doc).trim();
            if (text.length() < MIN_CHARS) {
                throw new BadRequestException(
                        "Could not extract enough text from the PDF. "
                        + "Make sure the PDF is text-based (not a scanned image) and is at least one page.");
            }
            return text;
        } catch (IOException e) {
            throw new BadRequestException("Failed to read the PDF file: " + e.getMessage());
        }
    }
}
