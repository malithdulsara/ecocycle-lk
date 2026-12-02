package lk.ecocycle.backend.classification;

import org.springframework.boot.context.properties.ConfigurationProperties;

// Settings under "app.ai" in application.yml
@ConfigurationProperties(prefix = "app.ai")
public record AiProperties(
        String url,              // where the Python AI service runs, e.g. http://localhost:8000
        String apiKey,           // must match AI_API_KEY of the AI service (empty = no key)
        int timeoutSeconds,      // give up waiting for an answer after this many seconds
        double uncertainBelow    // below this confidence the app asks the user to choose (SRS: 60%)
) {
}