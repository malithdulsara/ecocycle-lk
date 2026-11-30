package lk.ecocycle.backend.notification;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;

public interface CollectionReminderRunRepository extends JpaRepository<CollectionReminderRun, LocalDate> {
}