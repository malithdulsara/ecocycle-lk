package lk.ecocycle.backend.classification.dto;

// A collection centre that takes this material. distanceKm is null when we do not know where the user is.
public record NearbyCentre(
        Long id,
        String name,
        String address,
        String phone,
        String openingHours,
        double latitude,
        double longitude,
        Double distanceKm
) {
}