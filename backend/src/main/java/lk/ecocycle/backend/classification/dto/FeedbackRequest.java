package lk.ecocycle.backend.classification.dto;

import jakarta.validation.constraints.NotNull;

// "The AI was wrong, it is really ..." (or the user's choice when the AI was not sure)
public record FeedbackRequest(
        @NotNull(message = "Choose the right kind of waste")
        Long wasteTypeId,
        // The user agrees that the photo can be used to teach the next model
        Boolean shareForTraining, // left out = false
        // Optional: the phone's location, to list the nearest collection centres
        Double latitude,
        Double longitude
) {
}