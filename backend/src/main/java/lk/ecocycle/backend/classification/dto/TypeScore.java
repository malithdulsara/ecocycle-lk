package lk.ecocycle.backend.classification.dto;

import lk.ecocycle.backend.wastetype.dto.WasteTypeResponse;

// One of the AI's top 3 guesses
public record TypeScore(WasteTypeResponse wasteType, double confidence) {
}