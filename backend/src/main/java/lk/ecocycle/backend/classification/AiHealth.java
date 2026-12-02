package lk.ecocycle.backend.classification;

import java.util.List;

// The answer of the Python AI service (GET /health). online = false when it could not be reached.
public record AiHealth(boolean online, boolean modelLoaded, String modelVersion, List<String> classes, String error) {

    public static AiHealth offline(String error) {
        return new AiHealth(false, false, null, List.of(), error);
    }
}