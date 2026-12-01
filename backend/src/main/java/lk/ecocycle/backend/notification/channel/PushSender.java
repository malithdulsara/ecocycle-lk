package lk.ecocycle.backend.notification.channel;

import lk.ecocycle.backend.notification.NotificationProperties;
import lk.ecocycle.backend.notification.PushDeviceRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

// Push notifications to the mobile app through the Expo push service (it passes them on to
// Firebase for Android and Apple for iPhone). Free, and no Firebase key is needed here.
@Component
public class PushSender {

    // Expo takes at most 100 messages in one request
    private static final int BATCH_SIZE = 100;

    private static final Logger log = LoggerFactory.getLogger(PushSender.class);

    private final RestClient restClient;
    private final NotificationProperties.Push settings;
    private final PushDeviceRepository deviceRepository;

    public PushSender(NotificationProperties properties, PushDeviceRepository deviceRepository) {
        this.settings = properties.push();
        this.deviceRepository = deviceRepository;
        RestClient.Builder builder = RestClient.builder().baseUrl("https://exp.host/--/api/v2");
        if (settings.accessToken() != null && !settings.accessToken().isBlank()) {
            builder.defaultHeader("Authorization", "Bearer " + settings.accessToken());
        }
        this.restClient = builder.build();
    }

    // One push to one phone. link = the web page, e.g. "/my-requests" (the app opens its own screen for it).
    public record Message(String token, String title, String body, String link) {
    }

    public void send(List<Message> messages) {
        if (messages.isEmpty()) {
            return;
        }
        if (!settings.enabled()) {
            messages.forEach(m -> log.info("[PUSH off] to {}: {}", m.token(), m.title()));
            return;
        }
        for (int start = 0; start < messages.size(); start += BATCH_SIZE) {
            sendBatch(messages.subList(start, Math.min(start + BATCH_SIZE, messages.size())));
        }
    }

    private void sendBatch(List<Message> batch) {
        List<Map<String, Object>> body = batch.stream().map(this::toExpo).toList();
        try {
            ExpoResponse response = restClient.post()
                    .uri("/push/send")
                    .contentType(MediaType.APPLICATION_JSON)
                    .accept(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(ExpoResponse.class);
            removeGonePhones(batch, response);
            log.info("Push sent to {} phones", batch.size());
        } catch (RuntimeException e) {
            log.warn("Push to {} phones failed: {}", batch.size(), e.getMessage());
        }
    }

    private Map<String, Object> toExpo(Message message) {
        return Map.of(
                "to", message.token(),
                "title", message.title(),
                "body", message.body(),
                "data", Map.of("link", message.link() == null ? "" : message.link()),
                "sound", "default",
                "channelId", "default",
                "priority", "high");
    }

    // Expo answers with one ticket per message, in the same order
    private void removeGonePhones(List<Message> batch, ExpoResponse response) {
        if (response == null || response.data() == null) {
            return;
        }
        List<String> gone = new ArrayList<>();
        for (int i = 0; i < Math.min(batch.size(), response.data().size()); i++) {
            Ticket ticket = response.data().get(i);
            if ("error".equals(ticket.status())) {
                String error = ticket.details() == null ? null : String.valueOf(ticket.details().get("error"));
                if ("DeviceNotRegistered".equals(error)) {
                    gone.add(batch.get(i).token());
                } else {
                    log.warn("Push to {} failed: {}", batch.get(i).token(), ticket.message());
                }
            }
        }
        if (!gone.isEmpty()) {
            deviceRepository.deleteByTokenIn(gone);
            log.info("Removed {} phones that no longer have the app", gone.size());
        }
    }

    record ExpoResponse(List<Ticket> data) {
    }

    record Ticket(String status, String id, String message, Map<String, Object> details) {
    }
}