package lk.ecocycle.backend.points;

import lk.ecocycle.backend.common.exception.BadRequestException;
import lk.ecocycle.backend.common.exception.ResourceNotFoundException;
import lk.ecocycle.backend.notification.NotificationService;
import lk.ecocycle.backend.notification.NotificationType;
import lk.ecocycle.backend.points.dto.PointsSummary;
import lk.ecocycle.backend.recycling.CollectionCentre;
import lk.ecocycle.backend.recycling.DropOff;
import lk.ecocycle.backend.recycling.DropOffRepository;
import lk.ecocycle.backend.recycling.DropOffStatus;
import lk.ecocycle.backend.reward.Reward;
import lk.ecocycle.backend.reward.RewardRedemption;
import lk.ecocycle.backend.user.Role;
import lk.ecocycle.backend.user.User;
import lk.ecocycle.backend.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.InOrder;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PointsServiceImplTest {

    @Mock
    private RecyclingCardRepository cardRepository;
    @Mock
    private PointTransactionRepository transactionRepository;
    @Mock
    private DropOffRepository dropOffRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private NotificationService notificationService;

    @InjectMocks
    private PointsServiceImpl pointsService;

    private static User user(long id, Role role) {
        User user = new User();
        ReflectionTestUtils.setField(user, "id", id);
        user.setFullName("Kamala Silva");
        user.setRole(role);
        return user;
    }

    private static RewardRedemption redemption(User household, int points) {
        Reward reward = new Reward();
        reward.setName("Rs. 500 voucher");
        RewardRedemption redemption = new RewardRedemption();
        redemption.setReward(reward);
        redemption.setUser(household);
        redemption.setPoints(points);
        return redemption;
    }

    @Test
    void summaryAddsUpBalancePendingAndEarned() {
        when(transactionRepository.balanceOf(7L)).thenReturn(350L);
        when(dropOffRepository.sumPointsByHouseholdAndStatus(7L, DropOffStatus.PENDING_REVIEW)).thenReturn(40L);
        when(transactionRepository.totalEarnedBy(7L)).thenReturn(900L);

        PointsSummary summary = pointsService.getSummary(7L);

        assertThat(summary).isEqualTo(new PointsSummary(350, 40, 900));
    }

    @Test
    void debitSavesNegativeTransactionWhenBalanceIsEnough() {
        User household = user(7, Role.HOUSEHOLD);
        when(transactionRepository.balanceOf(7L)).thenReturn(500L);

        pointsService.debit(household, redemption(household, 500));

        ArgumentCaptor<PointTransaction> saved = ArgumentCaptor.forClass(PointTransaction.class);
        verify(transactionRepository).save(saved.capture());
        assertThat(saved.getValue().getPoints()).isEqualTo(-500);
        assertThat(saved.getValue().getType()).isEqualTo(TransactionType.REDEEMED);
        assertThat(saved.getValue().getDescription()).isEqualTo("Redeemed Rs. 500 voucher");
    }

    @Test
    void debitLocksTheCardBeforeReadingTheBalance() {
        User household = user(7, Role.HOUSEHOLD);
        when(transactionRepository.balanceOf(7L)).thenReturn(500L);

        pointsService.debit(household, redemption(household, 100));

        // Two redeems at the same time must not both spend the same points
        InOrder order = inOrder(cardRepository, transactionRepository);
        order.verify(cardRepository).lockByUserId(7L);
        order.verify(transactionRepository).balanceOf(7L);
    }

    @Test
    void debitFailsWhenBalanceIsTooLow() {
        User household = user(7, Role.HOUSEHOLD);
        when(transactionRepository.balanceOf(7L)).thenReturn(120L);

        assertThatThrownBy(() -> pointsService.debit(household, redemption(household, 500)))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("You need 380 more points for this reward");
        verify(transactionRepository, never()).save(any());
    }

    @Test
    void creditSavesEarnedPointsAndNotifiesHousehold() {
        User household = user(7, Role.HOUSEHOLD);
        CollectionCentre centre = new CollectionCentre();
        centre.setName("Maharagama Centre");
        DropOff dropOff = new DropOff();
        dropOff.setHousehold(household);
        dropOff.setCentre(centre);
        dropOff.setTotalPoints(1250);
        dropOff.setTotalWeightKg(new BigDecimal("12.50"));
        dropOff.setReceiptNumber("RCP-AAAA2222");

        pointsService.credit(dropOff);

        ArgumentCaptor<PointTransaction> saved = ArgumentCaptor.forClass(PointTransaction.class);
        verify(transactionRepository).save(saved.capture());
        assertThat(saved.getValue().getPoints()).isEqualTo(1250);
        assertThat(saved.getValue().getType()).isEqualTo(TransactionType.EARNED);
        assertThat(saved.getValue().getDescription()).isEqualTo("Recycled 12.5 kg at Maharagama Centre");
        verify(notificationService).notify(eq(7L), eq(NotificationType.POINTS), eq("You earned 1,250 points"),
                contains("RCP-AAAA2222"), eq("/my-points"));
    }

    @Test
    void findHouseholdByCodeIgnoresCaseAndSpaces() {
        User household = user(7, Role.HOUSEHOLD);
        RecyclingCard card = new RecyclingCard();
        card.setUser(household);
        when(cardRepository.findByCode("ECO-7KQ2M9XA")).thenReturn(Optional.of(card));

        assertThat(pointsService.findHouseholdByCode("  eco-7kq2m9xa ")).isSameAs(household);
    }

    @Test
    void findHouseholdByCodeRejectsUnknownCode() {
        when(cardRepository.findByCode("ECO-NOPE")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> pointsService.findHouseholdByCode("ECO-NOPE"))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void findHouseholdByCodeRejectsDisabledAccount() {
        User household = user(7, Role.HOUSEHOLD);
        household.setEnabled(false);
        RecyclingCard card = new RecyclingCard();
        card.setUser(household);
        when(cardRepository.findByCode("ECO-7KQ2M9XA")).thenReturn(Optional.of(card));

        assertThatThrownBy(() -> pointsService.findHouseholdByCode("ECO-7KQ2M9XA"))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("This account cannot earn points");
    }

    @Test
    void newCardGetsAnUnusedCode() {
        when(cardRepository.findById(7L)).thenReturn(Optional.empty());
        when(userRepository.getReferenceById(7L)).thenReturn(user(7, Role.HOUSEHOLD));
        when(cardRepository.existsByCode(any())).thenReturn(true, false); // first code is taken
        when(cardRepository.save(any(RecyclingCard.class))).thenAnswer(call -> call.getArgument(0));

        String code = pointsService.getMyCard(7L).code();

        assertThat(code).startsWith("ECO-");
        verify(cardRepository, org.mockito.Mockito.times(2)).existsByCode(any());
    }
}