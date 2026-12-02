package lk.ecocycle.backend.classification;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lk.ecocycle.backend.user.User;
import lk.ecocycle.backend.wastetype.WasteType;

import java.math.BigDecimal;
import java.time.Instant;

// One photo a user asked the AI about, and the user's answer if the AI was wrong
@Entity
@Table(name = "classifications")
public class Classification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "photo_file_name", nullable = false, length = 100)
    private String photoFileName;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "predicted_type_id", nullable = false)
    private WasteType predictedType;

    @Column(name = "item_label", nullable = false, length = 50)
    private String itemLabel;

    @Column(name = "item_name", nullable = false, length = 100)
    private String itemName;

    @Column(nullable = false, precision = 5, scale = 4)
    private BigDecimal confidence;

    @Column(name = "model_version", nullable = false, length = 50)
    private String modelVersion;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "corrected_type_id")
    private WasteType correctedType;

    @Column(name = "share_for_training", nullable = false)
    private boolean shareForTraining;

    @Column(name = "feedback_at")
    private Instant feedbackAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        createdAt = Instant.now();
    }

    // The answer to show: the user's correction if there is one, otherwise the AI's guess
    public WasteType getFinalType() {
        return correctedType != null ? correctedType : predictedType;
    }

    // The user said the AI was wrong
    public boolean isWrongPrediction() {
        return correctedType != null && !correctedType.getId().equals(predictedType.getId());
    }

    public Long getId() { return id; }

    public User getUser() { return user; }

    public void setUser(User user) { this.user = user; }

    public String getPhotoFileName() { return photoFileName; }

    public void setPhotoFileName(String photoFileName) { this.photoFileName = photoFileName; }

    public WasteType getPredictedType() { return predictedType; }

    public void setPredictedType(WasteType predictedType) { this.predictedType = predictedType; }

    public String getItemLabel() { return itemLabel; }

    public void setItemLabel(String itemLabel) { this.itemLabel = itemLabel; }

    public String getItemName() { return itemName; }

    public void setItemName(String itemName) { this.itemName = itemName; }

    public BigDecimal getConfidence() { return confidence; }

    public void setConfidence(BigDecimal confidence) { this.confidence = confidence; }

    public String getModelVersion() { return modelVersion; }

    public void setModelVersion(String modelVersion) { this.modelVersion = modelVersion; }

    public WasteType getCorrectedType() { return correctedType; }

    public void setCorrectedType(WasteType correctedType) { this.correctedType = correctedType; }

    public boolean isShareForTraining() { return shareForTraining; }

    public void setShareForTraining(boolean shareForTraining) { this.shareForTraining = shareForTraining; }

    public Instant getFeedbackAt() { return feedbackAt; }

    public void setFeedbackAt(Instant feedbackAt) { this.feedbackAt = feedbackAt; }

    public Instant getCreatedAt() { return createdAt; }
}