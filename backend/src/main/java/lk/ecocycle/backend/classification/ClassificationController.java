package lk.ecocycle.backend.classification;

import jakarta.validation.Valid;
import lk.ecocycle.backend.classification.dto.ClassificationResponse;
import lk.ecocycle.backend.classification.dto.ClassificationSummary;
import lk.ecocycle.backend.classification.dto.ClassifyResult;
import lk.ecocycle.backend.classification.dto.FeedbackRequest;
import lk.ecocycle.backend.common.ApiResponse;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/v1/classifications")
public class ClassificationController {

    private final ClassificationService classificationService;

    public ClassificationController(ClassificationService classificationService) {
        this.classificationService = classificationService;
    }

    // ---------- Any logged-in user ----------

    // form-data: "file" = the photo, optional "latitude" and "longitude" for the nearest centres
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<ClassifyResult> classify(Authentication auth,
                                                @RequestParam("file") MultipartFile file,
                                                @RequestParam(required = false) Double latitude,
                                                @RequestParam(required = false) Double longitude) {
        return ApiResponse.ok(classificationService.classify(userId(auth), file, latitude, longitude));
    }

    @PostMapping("/{id}/feedback")
    public ApiResponse<ClassifyResult> feedback(Authentication auth, @PathVariable Long id,
                                                @Valid @RequestBody FeedbackRequest request) {
        return ApiResponse.ok("Thank you! This helps the AI learn.", classificationService.giveFeedback(userId(auth), id, request));
    }

    @GetMapping("/my")
    public ApiResponse<List<ClassificationResponse>> getMine(Authentication auth) {
        return ApiResponse.ok(classificationService.getMine(userId(auth)));
    }

    // ---------- Admin ----------

    // ?wrongOnly=true: only the photos users corrected
    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<List<ClassificationResponse>> getAll(@RequestParam(defaultValue = "false") boolean wrongOnly) {
        return ApiResponse.ok(classificationService.getAll(wrongOnly));
    }

    @GetMapping("/summary")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<ClassificationSummary> getSummary() {
        return ApiResponse.ok(classificationService.getSummary());
    }

    // The token's "sub" claim is the user id
    private Long userId(Authentication auth) {
        return Long.valueOf(auth.getName());
    }
}