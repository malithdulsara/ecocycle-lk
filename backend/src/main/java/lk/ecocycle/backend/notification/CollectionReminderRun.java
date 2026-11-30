package lk.ecocycle.backend.notification;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.Instant;
import java.time.LocalDate;

// "Reminders for 2 Dec were sent to 120 households" (so they are never sent twice)
@Entity
@Table(name = "collection_reminder_runs")
public class CollectionReminderRun {

    @Id
    @Column(name = "collection_date")
    private LocalDate collectionDate;

    @Column(name = "sent_count", nullable = false)
    private int sentCount;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected CollectionReminderRun() {
    }

    public CollectionReminderRun(LocalDate collectionDate, int sentCount) {
        this.collectionDate = collectionDate;
        this.sentCount = sentCount;
    }

    @PrePersist
    void onCreate() {
        createdAt = Instant.now();
    }

    public LocalDate getCollectionDate() { return collectionDate; }

    public int getSentCount() { return sentCount; }
    public void setSentCount(int sentCount) { this.sentCount = sentCount; }
}