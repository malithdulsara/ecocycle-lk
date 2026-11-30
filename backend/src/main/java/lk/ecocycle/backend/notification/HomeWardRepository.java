package lk.ecocycle.backend.notification;

import lk.ecocycle.backend.address.Address;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;

import java.util.List;

// Read-only: which ward every household lives in
public interface HomeWardRepository extends Repository<Address, Long> {

    // Every address of every active household. The first row of each user is their home:
    // the default address, or else the oldest one (the same rule as "My schedule").
    @Query("select new lk.ecocycle.backend.notification.HomeWard(u.id, w.id, c.id) "
            + "from Address a join a.user u left join a.ward w left join w.council c "
            + "where u.role = lk.ecocycle.backend.user.Role.HOUSEHOLD and u.enabled = true "
            + "order by u.id, a.defaultAddress desc, a.createdAt asc")
    List<HomeWard> findAllHouseholdAddresses();
}