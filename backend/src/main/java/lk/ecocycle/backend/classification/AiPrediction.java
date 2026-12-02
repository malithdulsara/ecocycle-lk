package lk.ecocycle.backend.classification;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.util.List;

// The answer of the Python AI service (POST /classify)
@JsonIgnoreProperties(ignoreUnknown = true)
public record AiPrediction(
        String wasteType,        // waste type code, e.g. "PLASTIC"
        double confidence,       // 0 to 1
        Item item,               // the model's own, more detailed class
        List<TypeScore> top3,    // the 3 most likely waste types
        String modelVersion,
        long timeMs
) {
    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Item(String label, String name, double confidence) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record TypeScore(String wasteType, double confidence) {
    }
}