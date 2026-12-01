package lk.ecocycle.backend.notification;

import lk.ecocycle.backend.notification.channel.EmailSender;
import lk.ecocycle.backend.notification.channel.PushSender;
import lk.ecocycle.backend.notification.channel.SmsSender;
import lk.ecocycle.backend.notification.dto.NotificationResponse;
import lk.ecocycle.backend.user.User;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionalEventListener;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

// Sends the copies of a saved notification: live to the open browser, push to the mobile app, then email and SMS.
// Runs in the background after the transaction commits, so a slow email server or a failed SMS
// never slows down or undoes the action that caused the notification.
@Component
public class NotificationDispatcher {

    // The browser subscribes to "/user/queue/notifications": Spring sends each user only their own
    public static final String USER_QUEUE = "/queue/notifications";

    private static final Logger log = LoggerFactory.getLogger(NotificationDispatcher.class);

    private final NotificationRepository notificationRepository;
    private final NotificationPreferenceRepository preferenceRepository;
    private final SimpMessagingTemplate messagingTemplate;
    private final EmailSender emailSender;
    private final SmsSender smsSender;
    private final PushDeviceRepository deviceRepository;
    private final PushSender pushSender;
    private final NotificationProperties properties;

    public NotificationDispatcher(NotificationRepository notificationRepository,
                                  NotificationPreferenceRepository preferenceRepository,
                                  SimpMessagingTemplate messagingTemplate,
                                  EmailSender emailSender,
                                  SmsSender smsSender,
                                  PushDeviceRepository deviceRepository,
                                  PushSender pushSender,
                                  NotificationProperties properties) {
        this.notificationRepository = notificationRepository;
        this.preferenceRepository = preferenceRepository;
        this.messagingTemplate = messagingTemplate;
        this.emailSender = emailSender;
        this.smsSender = smsSender;
        this.deviceRepository = deviceRepository;
        this.pushSender = pushSender;
        this.properties = properties;
    }

    @Async
    @TransactionalEventListener(fallbackExecution = true)
    @Transactional(propagation = Propagation.REQUIRES_NEW, readOnly = true)
    public void onCreated(NotificationEvents.Created event) {
        List<Notification> notifications = notificationRepository.findByIdIn(event.notificationIds());
        Map<Long, NotificationPreference> preferences = preferenceRepository
                .findAllById(notifications.stream().map(n -> n.getUser().getId()).toList()).stream()
                .collect(Collectors.toMap(NotificationPreference::getUserId, Function.identity()));

        for (Notification notification : notifications) {
            User user = notification.getUser();
            NotificationPreference preference = preferences.getOrDefault(user.getId(), new NotificationPreference(user.getId()));
            pushLive(notification);
            if (preference.isEmailEnabled()) {
                sendEmail(user, notification);
            }
            if (preference.isSmsEnabled() && notification.getType().isSms() && user.getPhone() != null) {
                sendSms(user.getPhone(), notification.getTitle() + ". " + notification.getMessage());
            }
        }
        sendPush(notifications);
    }

    @Async
    @TransactionalEventListener(fallbackExecution = true)
    public void onSmsOnly(NotificationEvents.SmsOnly event) {
        sendSms(event.phone(), event.message());
    }

    private void pushLive(Notification notification) {
        try {
            messagingTemplate.convertAndSendToUser(String.valueOf(notification.getUser().getId()), USER_QUEUE,
                    NotificationResponse.from(notification));
        } catch (RuntimeException e) {
            log.warn("Live notification {} failed: {}", notification.getId(), e.getMessage());
        }
    }

    // Every phone of every user, in one go (a schedule change can reach thousands of households)
    private void sendPush(List<Notification> notifications) {
        try {
            Map<Long, List<PushDevice>> devices = deviceRepository
                    .findByUserIdIn(notifications.stream().map(n -> n.getUser().getId()).distinct().toList()).stream()
                    .collect(Collectors.groupingBy(PushDevice::getUserId));
            List<PushSender.Message> messages = new ArrayList<>();
            for (Notification notification : notifications) {
                for (PushDevice device : devices.getOrDefault(notification.getUser().getId(), List.of())) {
                    messages.add(new PushSender.Message(device.getToken(), notification.getTitle(),
                            notification.getMessage(), notification.getLink()));
                }
            }
            pushSender.send(messages);
        } catch (RuntimeException e) {
            log.warn("Push notifications failed: {}", e.getMessage());
        }
    }

    private void sendEmail(User user, Notification notification) {
        String link = notification.getLink() == null ? "" : notification.getLink();
        String body = "Hello " + user.getFullName() + ",\n\n"
                + notification.getMessage() + "\n\n"
                + "Open EcoCycle LK: " + properties.webUrl() + link + "\n\n"
                + "You can turn these emails off on the Notifications page.";
        try {
            emailSender.send(user.getEmail(), "EcoCycle LK: " + notification.getTitle(), body);
        } catch (RuntimeException e) {
            log.warn("Email for notification {} failed: {}", notification.getId(), e.getMessage());
        }
    }

    private void sendSms(String phone, String text) {
        try {
            smsSender.send(phone, "EcoCycle: " + text);
        } catch (RuntimeException e) {
            log.warn("SMS to {} failed: {}", phone, e.getMessage());
        }
    }
}