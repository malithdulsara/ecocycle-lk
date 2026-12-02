package lk.ecocycle.backend.classification;

import lk.ecocycle.backend.address.Address;
import lk.ecocycle.backend.address.AddressRepository;
import lk.ecocycle.backend.classification.dto.ClassificationResponse;
import lk.ecocycle.backend.classification.dto.ClassificationSummary;
import lk.ecocycle.backend.classification.dto.ClassifyResult;
import lk.ecocycle.backend.classification.dto.FeedbackRequest;
import lk.ecocycle.backend.classification.dto.NearbyCentre;
import lk.ecocycle.backend.classification.dto.TypeScore;
import lk.ecocycle.backend.common.exception.BadRequestException;
import lk.ecocycle.backend.common.exception.ResourceNotFoundException;
import lk.ecocycle.backend.common.exception.ServiceUnavailableException;
import lk.ecocycle.backend.recycling.CollectionCentre;
import lk.ecocycle.backend.recycling.CollectionCentreRepository;
import lk.ecocycle.backend.recycling.MaterialRate;
import lk.ecocycle.backend.recycling.MaterialRateRepository;
import lk.ecocycle.backend.schedule.CollectionStatus;
import lk.ecocycle.backend.schedule.ScheduleService;
import lk.ecocycle.backend.schedule.dto.UpcomingCollection;
import lk.ecocycle.backend.storage.FileStorageService;
import lk.ecocycle.backend.user.UserRepository;
import lk.ecocycle.backend.wastetype.WasteType;
import lk.ecocycle.backend.wastetype.WasteTypeRepository;
import lk.ecocycle.backend.wastetype.dto.WasteTypeResponse;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class ClassificationServiceImpl implements ClassificationService {

    private static final Set<String> IMAGE_TYPES = Set.of("image/jpeg", "image/png", "image/webp");
    private static final long MAX_SIZE_BYTES = 5L * 1024 * 1024; // 5 MB, the same as other photos
    private static final int SCHEDULE_DAYS = 14;
    private static final int CENTRES_TO_SHOW = 3;

    private final AiServiceClient aiServiceClient;
    private final AiProperties aiProperties;
    private final FileStorageService fileStorageService;
    private final ClassificationRepository classificationRepository;
    private final WasteTypeRepository wasteTypeRepository;
    private final UserRepository userRepository;
    private final AddressRepository addressRepository;
    private final ScheduleService scheduleService;
    private final MaterialRateRepository materialRateRepository;
    private final CollectionCentreRepository centreRepository;
    private final TransactionTemplate transactionTemplate;

    public ClassificationServiceImpl(AiServiceClient aiServiceClient,
                                     AiProperties aiProperties,
                                     FileStorageService fileStorageService,
                                     ClassificationRepository classificationRepository,
                                     WasteTypeRepository wasteTypeRepository,
                                     UserRepository userRepository,
                                     AddressRepository addressRepository,
                                     ScheduleService scheduleService,
                                     MaterialRateRepository materialRateRepository,
                                     CollectionCentreRepository centreRepository,
                                     TransactionTemplate transactionTemplate) {
        this.aiServiceClient = aiServiceClient;
        this.aiProperties = aiProperties;
        this.fileStorageService = fileStorageService;
        this.classificationRepository = classificationRepository;
        this.wasteTypeRepository = wasteTypeRepository;
        this.userRepository = userRepository;
        this.addressRepository = addressRepository;
        this.scheduleService = scheduleService;
        this.materialRateRepository = materialRateRepository;
        this.centreRepository = centreRepository;
        this.transactionTemplate = transactionTemplate;
    }

    // Not one big transaction: the AI call can take a few seconds, and we do not hold a database
    // connection while waiting. Only the saving part below runs in a transaction.
    @Override
    public ClassifyResult classify(Long userId, MultipartFile photo, Double latitude, Double longitude) {
        if (photo == null || photo.isEmpty()) {
            throw new BadRequestException("Please take or choose a photo");
        }
        if (photo.getSize() > MAX_SIZE_BYTES) {
            throw new BadRequestException("Photo must be 5 MB or smaller");
        }
        if (!IMAGE_TYPES.contains(photo.getContentType())) {
            throw new BadRequestException("Only JPG, PNG or WEBP photos are allowed");
        }
        byte[] bytes;
        try {
            bytes = photo.getBytes();
        } catch (IOException e) {
            throw new BadRequestException("Could not read the photo. Please try again.");
        }

        AiPrediction prediction = aiServiceClient.classify(bytes, "photo", photo.getContentType());
        // Keep the photo, so the user sees it in their history (and for training, if they agree)
        String fileName = fileStorageService.storeImage(photo);

        return transactionTemplate.execute(status -> {
            Map<String, WasteType> types = wasteTypesByCode();
            WasteType predicted = types.get(prediction.wasteType());
            if (predicted == null) {
                throw new ServiceUnavailableException("The AI model returned an unknown waste type: " + prediction.wasteType());
            }

            Classification classification = new Classification();
            classification.setUser(userRepository.getReferenceById(userId));
            classification.setPhotoFileName(fileName);
            classification.setPredictedType(predicted);
            classification.setItemLabel(cut(prediction.item().label(), 50));
            classification.setItemName(cut(prediction.item().name(), 100));
            classification.setConfidence(BigDecimal.valueOf(prediction.confidence()).setScale(4, RoundingMode.HALF_UP));
            classification.setModelVersion(cut(prediction.modelVersion(), 50));
            classificationRepository.save(classification);

            List<TypeScore> alternatives = prediction.top3() == null ? List.of() : prediction.top3().stream()
                    .filter(score -> types.containsKey(score.wasteType()))
                    .map(score -> new TypeScore(WasteTypeResponse.from(types.get(score.wasteType())), score.confidence()))
                    .toList();
            boolean uncertain = prediction.confidence() < aiProperties.uncertainBelow();
            return buildResult(userId, classification, uncertain, alternatives, latitude, longitude);
        });
    }

    @Override
    @Transactional
    public ClassifyResult giveFeedback(Long userId, Long classificationId, FeedbackRequest request) {
        Classification classification = classificationRepository.findWithDetailsByIdAndUserId(classificationId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Photo not found"));
        WasteType wasteType = wasteTypeRepository.findById(request.wasteTypeId())
                .orElseThrow(() -> new ResourceNotFoundException("Waste type not found"));

        classification.setCorrectedType(wasteType);
        classification.setShareForTraining(Boolean.TRUE.equals(request.shareForTraining()));
        classification.setFeedbackAt(Instant.now());
        return buildResult(userId, classification, false, List.of(), request.latitude(), request.longitude());
    }

    @Override
    @Transactional(readOnly = true)
    public List<ClassificationResponse> getMine(Long userId) {
        return classificationRepository.findTop20ByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(ClassificationResponse::from)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<ClassificationResponse> getAll(boolean wrongOnly) {
        List<Classification> list = wrongOnly
                ? classificationRepository.findLatestWrongPredictions()
                : classificationRepository.findTop200ByOrderByCreatedAtDesc();
        return list.stream().map(ClassificationResponse::from).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public ClassificationSummary getSummary() {
        Instant weekAgo = Instant.now().minus(7, ChronoUnit.DAYS);
        Double average = classificationRepository.averageConfidenceSince(weekAgo);
        return new ClassificationSummary(
                aiServiceClient.health(),
                classificationRepository.count(),
                classificationRepository.countByCreatedAtAfter(weekAgo),
                classificationRepository.countWrongPredictions(),
                classificationRepository.countSharedForTraining(),
                average == null ? null : Math.round(average * 10000) / 10000.0,
                aiProperties.uncertainBelow()
        );
    }

    // ---------- Helpers ----------

    // Adds what to do with the item: guide, next collection day at home, centres and points
    private ClassifyResult buildResult(Long userId, Classification classification, boolean uncertain,
                                       List<TypeScore> alternatives, Double latitude, Double longitude) {
        WasteType type = classification.getFinalType();
        Address home = homeAddress(userId);

        UpcomingCollection nextCollection = null;
        String collectionNote;
        if (home == null) {
            collectionNote = "Add your home address to see when this is collected.";
        } else if (home.getWard() == null) {
            collectionNote = "Your home is outside the wards we serve, so we do not know the collection day.";
        } else {
            nextCollection = scheduleService.getUpcomingCollections(home.getWard().getId(), SCHEDULE_DAYS)
                    .collections().stream()
                    .filter(c -> c.wasteType().code().equals(type.getCode()))
                    .filter(c -> c.status() != CollectionStatus.CANCELLED)
                    .findFirst()
                    .orElse(null);
            collectionNote = nextCollection != null ? null
                    : "It is not collected at your home in the next 2 weeks.";
        }

        BigDecimal pointsPerKg = materialRateRepository.findByWasteTypeId(type.getId())
                .map(MaterialRate::getPointsPerKg)
                .orElse(null);
        List<NearbyCentre> centres = pointsPerKg == null ? List.of() : nearestCentres(latitude, longitude, home);

        String itemLabel = classification.isWrongPrediction() ? null : classification.getItemLabel();
        return new ClassifyResult(
                ClassificationResponse.from(classification),
                WasteTypeResponse.from(type),
                uncertain,
                alternatives,
                DisposalGuides.forType(type.getCode(), itemLabel),
                nextCollection,
                collectionNote,
                pointsPerKg,
                centres
        );
    }

    // From the phone's location if we have it, otherwise from the home address
    private List<NearbyCentre> nearestCentres(Double latitude, Double longitude, Address home) {
        Double fromLat = null;
        Double fromLng = null;
        if (latitude != null && longitude != null && insideSriLanka(latitude, longitude)) {
            fromLat = latitude;
            fromLng = longitude;
        } else if (home != null) {
            fromLat = home.getLocation().getY();
            fromLng = home.getLocation().getX();
        }

        final Double lat = fromLat;
        final Double lng = fromLng;
        return centreRepository.findByActiveTrueOrderByNameAsc().stream()
                .map(centre -> toNearby(centre, lat, lng))
                .sorted(Comparator.comparing(NearbyCentre::distanceKm, Comparator.nullsLast(Comparator.naturalOrder())))
                .limit(CENTRES_TO_SHOW)
                .toList();
    }

    private NearbyCentre toNearby(CollectionCentre centre, Double lat, Double lng) {
        double centreLat = centre.getLocation().getY();
        double centreLng = centre.getLocation().getX();
        Double distance = lat == null ? null : Math.round(distanceKm(lat, lng, centreLat, centreLng) * 10) / 10.0;
        return new NearbyCentre(centre.getId(), centre.getName(), centre.getAddress(), centre.getPhone(),
                centre.getOpeningHours(), centreLat, centreLng, distance);
    }

    private Address homeAddress(Long userId) {
        List<Address> addresses = addressRepository.findByUserIdOrderByCreatedAtAsc(userId);
        return addresses.stream()
                .filter(Address::isDefaultAddress)
                .findFirst()
                .orElse(addresses.isEmpty() ? null : addresses.getFirst());
    }

    private Map<String, WasteType> wasteTypesByCode() {
        return wasteTypeRepository.findAllByOrderBySortOrderAsc().stream()
                .collect(Collectors.toMap(WasteType::getCode, Function.identity()));
    }

    // Straight-line distance between two GPS points (haversine formula)
    private static double distanceKm(double lat1, double lng1, double lat2, double lng2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
        return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    private static boolean insideSriLanka(double latitude, double longitude) {
        return latitude >= 5.8 && latitude <= 10.0 && longitude >= 79.4 && longitude <= 82.0;
    }

    private static String cut(String value, int max) {
        if (value == null || value.isBlank()) {
            return "unknown";
        }
        return value.length() <= max ? value : value.substring(0, max);
    }
}