package lk.ecocycle.backend.classification;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lk.ecocycle.backend.common.exception.BadRequestException;
import lk.ecocycle.backend.common.exception.ServiceUnavailableException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.List;
import java.util.Map;

// Calls the Python AI service (ai-service folder) over HTTP
@Component
public class AiServiceClient {

    private static final Logger log = LoggerFactory.getLogger(AiServiceClient.class);

    private final RestClient restClient;
    private final AiProperties properties;

    public AiServiceClient(AiProperties properties) {
        this.properties = properties;
        HttpClient httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(3))
                .version(HttpClient.Version.HTTP_1_1)
                .build();
        JdkClientHttpRequestFactory requestFactory = new JdkClientHttpRequestFactory(httpClient);
        requestFactory.setReadTimeout(Duration.ofSeconds(properties.timeoutSeconds()));
        RestClient.Builder builder = RestClient.builder()
                .baseUrl(properties.url())
                .requestFactory(requestFactory);
        if (properties.apiKey() != null && !properties.apiKey().isBlank()) {
            builder.defaultHeader("X-API-Key", properties.apiKey());
        }
        this.restClient = builder.build();
    }

    // Sends the photo and returns what the model thinks it is
    public AiPrediction classify(byte[] photo, String fileName, String contentType) {
        // form-data with one part called "file", like a browser upload
        HttpHeaders partHeaders = new HttpHeaders();
        partHeaders.setContentType(MediaType.parseMediaType(contentType));
        ByteArrayResource file = new ByteArrayResource(photo) {
            @Override
            public String getFilename() {
                return fileName;
            }
        };
        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        body.add("file", new HttpEntity<>(file, partHeaders));
        try {
            AiPrediction prediction = restClient.post()
                    .uri("/classify")
                    .contentType(MediaType.MULTIPART_FORM_DATA)
                    .body(body)
                    .retrieve()
                    .body(AiPrediction.class);
            if (prediction == null || prediction.wasteType() == null) {
                throw new ServiceUnavailableException("The AI service gave an empty answer");
            }
            return prediction;
        } catch (RestClientResponseException e) {
            String detail = detailOf(e);
            if (e.getStatusCode().value() == HttpStatus.BAD_REQUEST.value()) {
                throw new BadRequestException(detail);
            }
            log.warn("AI service answered {}: {}", e.getStatusCode(), detail);
            if (e.getStatusCode().value() == HttpStatus.UNAUTHORIZED.value()) {
                throw new ServiceUnavailableException("The AI service refused the API key. Check app.ai.api-key and AI_API_KEY.");
            }
            throw new ServiceUnavailableException("The AI service is not ready: " + detail);
        } catch (ResourceAccessException e) {
            log.warn("AI service not reachable at {}: {}", properties.url(), e.getMessage());
            throw new ServiceUnavailableException("The AI service is not running. Please try again later.");
        }
    }

    // For the admin page: is the AI service running, and which model does it use?
    public AiHealth health() {
        try {
            HealthAnswer health = restClient.get().uri("/health").retrieve().body(HealthAnswer.class);
            if (health == null) {
                return AiHealth.offline("Empty answer from " + properties.url());
            }
            return new AiHealth(true, health.modelLoaded(), health.modelVersion(), health.classes(), health.error());
        } catch (RestClientException e) {
            log.debug("AI service health check failed", e);
            return AiHealth.offline("Cannot reach the AI service at " + properties.url());
        }
    }

    // FastAPI errors look like {"detail": "Photo must be 5 MB or smaller"}
    private String detailOf(RestClientResponseException e) {
        try {
            Map<?, ?> body = e.getResponseBodyAs(Map.class);
            if (body != null && body.get("detail") instanceof String detail) {
                return detail;
            }
        } catch (RuntimeException ignored) {
            // not JSON
        }
        return e.getStatusText();
    }

    // What GET /health of the AI service sends back
    @JsonIgnoreProperties(ignoreUnknown = true)
    private record HealthAnswer(boolean modelLoaded, String modelVersion, List<String> classes, String error) {
    }
}