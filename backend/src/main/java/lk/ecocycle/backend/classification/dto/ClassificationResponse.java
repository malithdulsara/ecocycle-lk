package lk.ecocycle.backend.classification.dto;

import lk.ecocycle.backend.classification.Classification;
import lk.ecocycle.backend.wastetype.dto.WasteTypeResponse;

import java.time.Instant;

// One saved photo and what the AI said about it
public record ClassificationResponse(
        Long id,
        String photoFileName,
        WasteTypeResponse predictedType,
        String itemName,
        double confidence,
        WasteTypeResponse correctedType, // null = the user did not correct it
        boolean wrongPrediction,
        boolean shareForTraining,
        String modelVersion,
        Long userId,
        String userName,
        Instant createdAt
) {
    public static ClassificationResponse from(Classification c) {
        return new ClassificationResponse(
                c.getId(),
                c.getPhotoFileName(),
                WasteTypeResponse.from(c.getPredictedType()),
                c.getItemName(),
                c.getConfidence().doubleValue(),
                c.getCorrectedType() == null ? null : WasteTypeResponse.from(c.getCorrectedType()),
                c.isWrongPrediction(),
                c.isShareForTraining(),
                c.getModelVersion(),
                c.getUser().getId(),
                c.getUser().getFullName(),
                c.getCreatedAt()
        );
    }
}