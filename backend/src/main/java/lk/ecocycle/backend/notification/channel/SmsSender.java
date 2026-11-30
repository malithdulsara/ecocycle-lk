package lk.ecocycle.backend.notification.channel;

// Sends one SMS. Which one is used depends on app.notifications.sms.provider.
public interface SmsSender {

    // Long messages cost more than one SMS, so they are cut
    int MAX_LENGTH = 300;

    void send(String phone, String message);

    // "0771234567" -> "94771234567" (the format SMS gateways want)
    static String toInternational(String phone) {
        String digits = phone.replaceAll("\\D", "");
        if (digits.startsWith("0") && digits.length() == 10) {
            return "94" + digits.substring(1);
        }
        return digits;
    }

    static String shorten(String message) {
        return message.length() <= MAX_LENGTH ? message : message.substring(0, MAX_LENGTH - 3) + "...";
    }
}