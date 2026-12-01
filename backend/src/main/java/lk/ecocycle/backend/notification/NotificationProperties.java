package lk.ecocycle.backend.notification;

import org.springframework.boot.context.properties.ConfigurationProperties;

// Settings under "app.notifications" in application.yml
@ConfigurationProperties(prefix = "app.notifications")
public record NotificationProperties(
        String webUrl,       // links in emails point here, e.g. http://localhost:5173
        Email email,
        Sms sms,
        Push push,
        Reminders reminders
) {
    // enabled = false: emails are only written to the log
    public record Email(boolean enabled, String from) {
    }

    // provider = "log" (only written to the log) or "notifylk" (real SMS through notify.lk)
    public record Sms(String provider, NotifyLk notifyLk) {
    }

    public record NotifyLk(String userId, String apiKey, String senderId) {
    }

    // Push notifications to the mobile app through Expo. enabled = false: only written to the log.
    // accessToken is only needed if you turn on "enhanced push security" in your Expo account.
    public record Push(boolean enabled, String accessToken) {
    }

    // cron = when the "collection tomorrow" reminders go out (Sri Lanka time)
    public record Reminders(boolean enabled, String cron) {
    }
}