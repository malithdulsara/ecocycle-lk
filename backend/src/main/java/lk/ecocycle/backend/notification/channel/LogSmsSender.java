package lk.ecocycle.backend.notification.channel;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

// For development: the SMS is only written to the backend log (costs nothing)
@Component
@ConditionalOnProperty(name = "app.notifications.sms.provider", havingValue = "log", matchIfMissing = true)
public class LogSmsSender implements SmsSender {

    private static final Logger log = LoggerFactory.getLogger(LogSmsSender.class);

    @Override
    public void send(String phone, String message) {
        log.info("SMS (log only) to {}: {}", SmsSender.toInternational(phone), SmsSender.shorten(message));
    }
}