package lk.ecocycle.backend.classification;

import lk.ecocycle.backend.classification.dto.ClassificationResponse;
import lk.ecocycle.backend.classification.dto.ClassificationSummary;
import lk.ecocycle.backend.classification.dto.ClassifyResult;
import lk.ecocycle.backend.classification.dto.FeedbackRequest;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

public interface ClassificationService {

    // Sends the photo to the AI service, saves the result and adds the disposal guide.
    // latitude/longitude (optional): the phone's location, to find the nearest collection centres.
    ClassifyResult classify(Long userId, MultipartFile photo, Double latitude, Double longitude);

    // The user says what the item really is (the AI was wrong, or not sure)
    ClassifyResult giveFeedback(Long userId, Long classificationId, FeedbackRequest request);

    // The user's own latest photos
    List<ClassificationResponse> getMine(Long userId);

    // Admin: latest photos (wrongOnly = only the ones users corrected)
    List<ClassificationResponse> getAll(boolean wrongOnly);

    // Admin: AI service status and numbers
    ClassificationSummary getSummary();
}