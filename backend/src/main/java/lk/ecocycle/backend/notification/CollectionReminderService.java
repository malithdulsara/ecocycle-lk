package lk.ecocycle.backend.notification;

import lk.ecocycle.backend.notification.dto.ReminderRunResponse;
import lk.ecocycle.backend.schedule.CollectionStatus;
import lk.ecocycle.backend.schedule.ScheduleService;
import lk.ecocycle.backend.schedule.dto.UpcomingCollection;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

// Every evening: "Plastic collection tomorrow, 7:00 AM - 10:00 AM" to each household whose ward has a collection
@Service
@Transactional
public class CollectionReminderService {

    private static final Logger log = LoggerFactory.getLogger(CollectionReminderService.class);
    private static final ZoneId SRI_LANKA = ZoneId.of("Asia/Colombo");
    // Today and tomorrow
    private static final int DAYS = 2;

    private final HouseholdAudience audience;
    private final ScheduleService scheduleService;
    private final NotificationService notificationService;
    private final NotificationPreferenceRepository preferenceRepository;
    private final CollectionReminderRunRepository runRepository;
    private final NotificationProperties properties;

    public CollectionReminderService(HouseholdAudience audience,
                                     ScheduleService scheduleService,
                                     NotificationService notificationService,
                                     NotificationPreferenceRepository preferenceRepository,
                                     CollectionReminderRunRepository runRepository,
                                     NotificationProperties properties) {
        this.audience = audience;
        this.scheduleService = scheduleService;
        this.notificationService = notificationService;
        this.preferenceRepository = preferenceRepository;
        this.runRepository = runRepository;
        this.properties = properties;
    }

    // Runs by itself at the time in app.notifications.reminders.cron (default 6 PM, Sri Lanka time)
    @Scheduled(cron = "${app.notifications.reminders.cron}", zone = "Asia/Colombo")
    public void sendEveningReminders() {
        LocalDate tomorrow = LocalDate.now(SRI_LANKA).plusDays(1);
        if (!properties.reminders().enabled() || runRepository.existsById(tomorrow)) {
            return;
        }
        int households = sendFor(tomorrow);
        runRepository.save(new CollectionReminderRun(tomorrow, households));
        log.info("Collection reminders for {} sent to {} households", tomorrow, households);
    }

    // Admin: send tomorrow's reminders now (for testing). Sends again even if they already went out.
    public ReminderRunResponse sendTomorrowNow() {
        LocalDate tomorrow = LocalDate.now(SRI_LANKA).plusDays(1);
        int households = sendFor(tomorrow);
        CollectionReminderRun run = runRepository.findById(tomorrow)
                .orElseGet(() -> new CollectionReminderRun(tomorrow, 0));
        run.setSentCount(households);
        runRepository.save(run);
        return new ReminderRunResponse(tomorrow, households);
    }

    private int sendFor(LocalDate day) {
        Set<Long> optedOut = preferenceRepository.findAll().stream()
                .filter(p -> !p.isCollectionReminders())
                .map(NotificationPreference::getUserId)
                .collect(Collectors.toSet());
        Map<Long, List<Long>> householdsByWard = audience.homes().stream()
                .filter(home -> !optedOut.contains(home.userId()))
                .collect(Collectors.groupingBy(HomeWard::wardId,
                        Collectors.mapping(HomeWard::userId, Collectors.toList())));

        int sent = 0;
        for (Map.Entry<Long, List<Long>> ward : householdsByWard.entrySet()) {
            List<UpcomingCollection> collections = scheduleService.getUpcomingCollections(ward.getKey(), DAYS)
                    .collections().stream()
                    .filter(c -> c.date().equals(day) && c.status() != CollectionStatus.CANCELLED)
                    .toList();
            if (collections.isEmpty()) {
                continue;
            }
            notificationService.notifyAll(ward.getValue(), NotificationType.COLLECTION_REMINDER,
                    "Collection tomorrow (" + NotificationFormats.date(day) + ")",
                    message(collections), "/my-schedule");
            sent += ward.getValue().size();
        }
        return sent;
    }

    // "Plastic 7:00 AM - 10:00 AM, Paper 2:00 PM - 4:00 PM (moved from Tue 1 Dec). Please put your waste out on time."
    private String message(List<UpcomingCollection> collections) {
        Function<UpcomingCollection, String> line = c -> c.wasteType().name() + " "
                + NotificationFormats.time(c.startTime()) + " - " + NotificationFormats.time(c.endTime())
                + (c.originalDate() == null ? "" : " (moved from " + NotificationFormats.date(c.originalDate()) + ")");
        return collections.stream().map(line).collect(Collectors.joining(", "))
                + ". Please put your waste out on time.";
    }
}