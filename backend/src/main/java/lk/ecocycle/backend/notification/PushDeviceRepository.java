package lk.ecocycle.backend.notification;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface PushDeviceRepository extends JpaRepository<PushDevice, Long> {

    Optional<PushDevice> findByToken(String token);

    List<PushDevice> findByUserIdIn(Collection<Long> userIds);

    @Modifying
    @Transactional
    @Query("delete from PushDevice d where d.userId = :userId and d.token = :token")
    int deleteByUserIdAndToken(@Param("userId") Long userId, @Param("token") String token);

    // Phones Expo says are gone (app uninstalled). Own transaction: the sender runs inside a read-only one.
    @Modifying
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    @Query("delete from PushDevice d where d.token in :tokens")
    int deleteByTokenIn(@Param("tokens") Collection<String> tokens);
}