package lk.ecocycle.backend.notification;

// A household and the ward of its home address (wardId / councilId are null when the home is outside every ward)
public record HomeWard(Long userId, Long wardId, Long councilId) {
}