package lk.ecocycle.backend.classification.dto;

import lk.ecocycle.backend.schedule.dto.UpcomingCollection;
import lk.ecocycle.backend.wastetype.dto.WasteTypeResponse;

import java.math.BigDecimal;
import java.util.List;

// Everything the app shows after a photo: what it is and what to do with it
public record ClassifyResult(
        ClassificationResponse classification,
        // The answer to use: the user's choice if they corrected the AI, otherwise the AI's guess
        WasteTypeResponse wasteType,
        // true = confidence is below 60%: the app asks the user to choose
        boolean uncertain,
        // The AI's top 3 guesses (empty after the user corrected it)
        List<TypeScore> alternatives,
        DisposalGuide guide,
        // When this waste type is next collected at the user's home (null = not in the next 2 weeks)
        UpcomingCollection nextCollection,
        // Why there is no nextCollection, e.g. "Add your home address ..."
        String collectionNote,
        // Points for 1 kg at a collection centre (null = centres do not take it)
        BigDecimal pointsPerKg,
        // Nearest collection centres that take it (empty when pointsPerKg is null)
        List<NearbyCentre> centres
) {
}