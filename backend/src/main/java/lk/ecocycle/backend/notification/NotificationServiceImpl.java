package lk.ecocycle.backend.notification;

import lk.ecocycle.backend.common.exception.ResourceNotFoundException;
import lk.ecocycle.backend.notification.dto.NotificationResponse;
import lk.ecocycle.backend.notification.dto.PreferencesRequest;
import lk.ecocycle.backend.notification.dto.PreferencesResponse;
import lk.ecocycle.backend.notification.dto.RegisterDeviceRequest;
import lk.ecocycle.backend.user.User;
import lk.ecocycle.backend.user.UserRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Collection;
import java.util.List;

@Service
@Transactional
public class NotificationServiceImpl implements NotificationService {

    private static final int TITLE_LENGTH = 120;
    private static final int MESSAGE_LENGTH = 500;

    private final NotificationRepository notificationRepository;
    private final NotificationPreferenceRepository preferenceRepository;
    private final UserRepository userRepository;
    private final PushDeviceRepository deviceRepository;
    private final ApplicationEventPublisher events;

    public NotificationServiceImpl(NotificationRepository notificationRepository,
                                   NotificationPreferenceRepository preferenceRepository,
                                   UserRepository userRepository,
                                   PushDeviceRepository deviceRepository,
                                   ApplicationEventPublisher events) {
        this.notificationRepository = notificationRepository;
        this.preferenceRepository = preferenceRepository;
        this.userRepository = userRepository;
        this.deviceRepository = deviceRepository;
        this.events = events;
    }

    // ---------- Used by other services ----------

    @Override
    public void notify(Long userId, NotificationType type, String title, String message, String link) {
        notifyAll(List.of(userId), type, title, message, link);
    }

    @Override
    public void notifyAll(Collection<Long> userIds, NotificationType type, String title, String message, String link) {
        if (userIds.isEmpty()) {
            return;
        }
        List<Notification> rows = userIds.stream().distinct().map(userId -> {
            Notification notification = new Notification();
            notification.setUser(userRepository.getReferenceById(userId));
            notification.setType(type);
            notification.setTitle(cut(title, TITLE_LENGTH));
            notification.setMessage(cut(message, MESSAGE_LENGTH));
            notification.setLink(link);
            return notification;
        }).toList();
        notificationRepository.saveAll(rows);
        events.publishEvent(new NotificationEvents.Created(rows.stream().map(Notification::getId).toList()));
    }

    @Override
    public void sendSms(String phone, String message) {
        if (phone != null && !phone.isBlank()) {
            events.publishEvent(new NotificationEvents.SmsOnly(phone, message));
        }
    }

    // ---------- The logged-in user ----------

    @Override
    @Transactional(readOnly = true)
    public List<NotificationResponse> getMine(Long userId) {
        return notificationRepository.findTop50ByUserIdOrderByCreatedAtDescIdDesc(userId).stream()
                .map(NotificationResponse::from)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public long countUnread(Long userId) {
        return notificationRepository.countByUserIdAndReadAtIsNull(userId);
    }

    @Override
    public NotificationResponse markRead(Long userId, Long notificationId) {
        Notification notification = notificationRepository.findByIdAndUserId(notificationId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found"));
        if (notification.getReadAt() == null) {
            notification.setReadAt(Instant.now());
        }
        return NotificationResponse.from(notification);
    }

    @Override
    public int markAllRead(Long userId) {
        return notificationRepository.markAllRead(userId, Instant.now());
    }

    @Override
    @Transactional(readOnly = true)
    public PreferencesResponse getPreferences(Long userId) {
        NotificationPreference preference = preferenceRepository.findById(userId)
                .orElseGet(() -> new NotificationPreference(userId));
        return toResponse(preference, findUser(userId));
    }

    @Override
    public PreferencesResponse updatePreferences(Long userId, PreferencesRequest request) {
        User user = findUser(userId);
        NotificationPreference preference = preferenceRepository.findById(userId)
                .orElseGet(() -> new NotificationPreference(userId));
        preference.setEmailEnabled(request.emailEnabled());
        preference.setSmsEnabled(request.smsEnabled());
        preference.setCollectionReminders(request.collectionReminders());
        return toResponse(preferenceRepository.save(preference), user);
    }

    // ---------- Mobile app push ----------

    @Override
    public void registerDevice(Long userId, RegisterDeviceRequest request) {
        PushDevice device = deviceRepository.findByToken(request.token())
                .orElseGet(() -> new PushDevice(request.token()));
        device.seen(userId, request.platform());
        deviceRepository.save(device);
    }

    @Override
    public void removeDevice(Long userId, String token) {
        deviceRepository.deleteByUserIdAndToken(userId, token);
    }

    // ---------- Helpers ----------

    private User findUser(Long userId) {
        return userRepository.findById(userId).orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    private PreferencesResponse toResponse(NotificationPreference preference, User user) {
        return new PreferencesResponse(preference.isEmailEnabled(), preference.isSmsEnabled(),
                preference.isCollectionReminders(), user.getEmail(), user.getPhone());
    }

    private String cut(String text, int max) {
        return text.length() <= max ? text : text.substring(0, max - 3) + "...";
    }
}