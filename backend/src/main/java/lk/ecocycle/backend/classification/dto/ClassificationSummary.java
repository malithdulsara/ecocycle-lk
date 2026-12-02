package lk.ecocycle.backend.classification.dto;

import lk.ecocycle.backend.classification.AiHealth;

// Admin page: is the AI running and how well is it doing?
public record ClassificationSummary(
        AiHealth aiService,
        long totalPhotos,
        long photosLast7Days,
        long wrongPredictions,        // users said the AI was wrong
        long sharedForTraining,       // photos users allowed us to use for the next model
        Double averageConfidence7Days, // null = no photos in the last 7 days
        double uncertainBelow
) {
}