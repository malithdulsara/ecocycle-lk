package lk.ecocycle.backend.common.exception;

// Another service we depend on (e.g. the AI service) is down or not ready. Answered with HTTP 503.
public class ServiceUnavailableException extends RuntimeException {
    public ServiceUnavailableException(String message) {
        super(message);
    }
}