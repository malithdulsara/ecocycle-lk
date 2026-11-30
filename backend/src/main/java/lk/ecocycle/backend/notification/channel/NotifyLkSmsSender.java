package lk.ecocycle.backend.notification.channel;

import lk.ecocycle.backend.notification.NotificationProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

// Real SMS through the notify.lk gateway (Sri Lanka). Turn it on with app.notifications.sms.provider=notifylk
// and the user id, API key and sender id from your notify.lk account.
@Component
@ConditionalOnProperty(name = "app.notifications.sms.provider", havingValue = "notifylk")
public class NotifyLkSmsSender implements SmsSender {

    private static final Logger log = LoggerFactory.getLogger(NotifyLkSmsSender.class);

    private final RestClient restClient = RestClient.create("https://app.notify.lk/api/v1");
    private final NotificationProperties.NotifyLk account;

    public NotifyLkSmsSender(NotificationProperties properties) {
        this.account = properties.sms().notifyLk();
    }

    @Override
    public void send(String phone, String message) {
        String to = SmsSender.toInternational(phone);
        restClient.get()
                .uri(builder -> builder.path("/send")
                        .queryParam("user_id", account.userId())
                        .queryParam("api_key", account.apiKey())
                        .queryParam("sender_id", account.senderId())
                        .queryParam("to", to)
                        .queryParam("message", SmsSender.shorten(message))
                        .build())
                .retrieve()
                .toBodilessEntity();
        log.info("SMS sent to {}", to);
    }
}