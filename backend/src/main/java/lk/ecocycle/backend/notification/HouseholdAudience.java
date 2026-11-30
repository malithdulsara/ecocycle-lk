package lk.ecocycle.backend.notification;

import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

// Finds which households to tell about a ward or a council
@Component
@Transactional(readOnly = true)
public class HouseholdAudience {

    private final HomeWardRepository homeWardRepository;

    public HouseholdAudience(HomeWardRepository homeWardRepository) {
        this.homeWardRepository = homeWardRepository;
    }

    // One row per household: the ward of its home address. Homes outside every ward are left out.
    public List<HomeWard> homes() {
        Map<Long, HomeWard> homeByUser = new LinkedHashMap<>();
        for (HomeWard row : homeWardRepository.findAllHouseholdAddresses()) {
            homeByUser.putIfAbsent(row.userId(), row);
        }
        return homeByUser.values().stream().filter(home -> home.wardId() != null).toList();
    }

    // Households whose home is in one of these wards
    public List<Long> livingIn(Collection<Long> wardIds) {
        return homes().stream()
                .filter(home -> wardIds.contains(home.wardId()))
                .map(HomeWard::userId)
                .toList();
    }

    // Wards of a council that have at least one household
    public List<Long> wardsInCouncil(Long councilId) {
        return homes().stream()
                .filter(home -> Objects.equals(home.councilId(), councilId))
                .map(HomeWard::wardId)
                .distinct()
                .toList();
    }
}