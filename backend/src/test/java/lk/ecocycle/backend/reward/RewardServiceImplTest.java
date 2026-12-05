package lk.ecocycle.backend.reward;

import lk.ecocycle.backend.common.exception.BadRequestException;
import lk.ecocycle.backend.common.exception.ResourceNotFoundException;
import lk.ecocycle.backend.points.PointsService;
import lk.ecocycle.backend.reward.dto.RedemptionResponse;
import lk.ecocycle.backend.reward.dto.RewardRequest;
import lk.ecocycle.backend.reward.dto.RewardResponse;
import lk.ecocycle.backend.user.Role;
import lk.ecocycle.backend.user.User;
import lk.ecocycle.backend.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RewardServiceImplTest {

    @Mock
    private RewardRepository rewardRepository;
    @Mock
    private RewardRedemptionRepository redemptionRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private PointsService pointsService;

    @InjectMocks
    private RewardServiceImpl rewardService;

    private static Reward reward(int cost, Integer stock, boolean active) {
        Reward reward = new Reward();
        ReflectionTestUtils.setField(reward, "id", 3L);
        reward.setName("Cloth bag");
        reward.setPointsCost(cost);
        reward.setStock(stock);
        reward.setActive(active);
        return reward;
    }

    private static User household() {
        User user = new User();
        ReflectionTestUtils.setField(user, "id", 7L);
        user.setFullName("Kamala Silva");
        user.setRole(Role.HOUSEHOLD);
        return user;
    }

    @Test
    void redeemIssuesVoucherAndTakesOneFromStock() {
        Reward reward = reward(200, 5, true);
        when(rewardRepository.lockById(3L)).thenReturn(Optional.of(reward));
        when(userRepository.findById(7L)).thenReturn(Optional.of(household()));

        RedemptionResponse response = rewardService.redeem(7L, 3L);

        assertThat(response.voucherCode()).matches("VCH-[A-Z2-9]{8}");
        assertThat(response.points()).isEqualTo(200);
        assertThat(response.status()).isEqualTo(RedemptionStatus.ISSUED);
        assertThat(reward.getStock()).isEqualTo(4);
        verify(pointsService).debit(any(User.class), any(RewardRedemption.class));
    }

    @Test
    void unlimitedStockStaysUnlimited() {
        Reward reward = reward(200, null, true);
        when(rewardRepository.lockById(3L)).thenReturn(Optional.of(reward));
        when(userRepository.findById(7L)).thenReturn(Optional.of(household()));

        rewardService.redeem(7L, 3L);

        assertThat(reward.getStock()).isNull();
    }

    @Test
    void outOfStockRewardCannotBeRedeemed() {
        when(rewardRepository.lockById(3L)).thenReturn(Optional.of(reward(200, 0, true)));

        assertThatThrownBy(() -> rewardService.redeem(7L, 3L))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("out of stock");
        verify(pointsService, never()).debit(any(), any());
    }

    @Test
    void hiddenRewardLooksLikeItDoesNotExist() {
        when(rewardRepository.lockById(3L)).thenReturn(Optional.of(reward(200, 5, false)));

        assertThatThrownBy(() -> rewardService.redeem(7L, 3L))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void stockIsNotTakenWhenPointsAreTooLow() {
        Reward reward = reward(200, 5, true);
        when(rewardRepository.lockById(3L)).thenReturn(Optional.of(reward));
        when(userRepository.findById(7L)).thenReturn(Optional.of(household()));
        doThrow(new BadRequestException("You need 50 more points for this reward"))
                .when(pointsService).debit(any(), any());

        assertThatThrownBy(() -> rewardService.redeem(7L, 3L)).isInstanceOf(BadRequestException.class);
        assertThat(reward.getStock()).isEqualTo(5);
    }

    @Test
    void voucherCanBeCollectedOnlyOnce() {
        RewardRedemption redemption = new RewardRedemption();
        redemption.setReward(reward(200, 5, true));
        redemption.setUser(household());
        redemption.setVoucherCode("VCH-ABCD2345");
        when(redemptionRepository.findByVoucherCode("VCH-ABCD2345")).thenReturn(Optional.of(redemption));

        RedemptionResponse first = rewardService.collect(" vch-abcd2345 ");

        assertThat(first.status()).isEqualTo(RedemptionStatus.COLLECTED);
        assertThat(first.collectedAt()).isNotNull();
        assertThatThrownBy(() -> rewardService.collect("VCH-ABCD2345"))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("This voucher was already used");
    }

    @Test
    void createTrimsTextAndTreatsBlankDescriptionAsEmpty() {
        when(rewardRepository.save(any(Reward.class))).thenAnswer(call -> call.getArgument(0));

        RewardResponse response = rewardService.create(new RewardRequest("  Cloth bag ", "   ", 150, null, null));

        assertThat(response.name()).isEqualTo("Cloth bag");
        assertThat(response.description()).isNull();
        assertThat(response.stock()).isNull();
        assertThat(response.active()).isTrue();
    }
}