package lk.ecocycle.backend.notification.channel;

import lk.ecocycle.backend.notification.NotificationProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Component;

// Sends plain-text emails with Spring Mail.
// While app.notifications.email.enabled is false (the default), emails are only written to the log.
@Component
public class EmailSender {

    private static final Logger log = LoggerFactory.getLogger(EmailSender.class);

    private final ObjectProvider<JavaMailSender> mailSender;
    private final NotificationProperties properties;

    public EmailSender(ObjectProvider<JavaMailSender> mailSender, NotificationProperties properties) {
        this.mailSender = mailSender;
        this.properties = properties;
    }

    public void send(String to, String subject, String body) {
        if (!properties.email().enabled()) {
            log.info("Email not sent (email is off): to={} subject=\"{}\"", to, subject);
            return;
        }
        // Spring only creates a JavaMailSender when spring.mail.host is set
        JavaMailSender sender = mailSender.getIfAvailable();
        if (sender == null) {
            log.warn("Email not sent: set spring.mail.host to send emails");
            return;
        }
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(properties.email().from());
        message.setTo(to);
        message.setSubject(subject);
        message.setText(body);
        sender.send(message);
        log.info("Email sent: to={} subject=\"{}\"", to, subject);
    }
}