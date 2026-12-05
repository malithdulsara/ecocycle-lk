package lk.ecocycle.backend.reward;

import lk.ecocycle.backend.support.IntegrationTest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static lk.ecocycle.backend.support.ApiTestClient.ADMIN_EMAIL;
import static lk.ecocycle.backend.support.ApiTestClient.ADMIN_PASSWORD;
import static lk.ecocycle.backend.support.ApiTestClient.PASSWORD;
import static lk.ecocycle.backend.support.ApiTestClient.bearer;
import static lk.ecocycle.backend.support.ApiTestClient.login;
import static lk.ecocycle.backend.support.ApiTestClient.read;
import static lk.ecocycle.backend.support.ApiTestClient.registerHousehold;
import static lk.ecocycle.backend.support.ApiTestClient.uniqueEmail;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Points -> reward -> voucher, end to end, on a real database.
// This also checks the @Transactional rollback: a failed redeem must not leave a voucher or take stock.
@IntegrationTest
class RewardRedeemIntegrationTest {

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private JdbcTemplate jdbc;

    private String adminToken;
    private String householdToken;
    private long householdId;

    @BeforeEach
    void setUp() throws Exception {
        adminToken = login(mockMvc, ADMIN_EMAIL, ADMIN_PASSWORD);
        String email = uniqueEmail("recycler");
        String registered = registerHousehold(mockMvc, email);
        householdId = ((Number) read(registered, "$.data.user.id")).longValue();
        householdToken = login(mockMvc, email, PASSWORD);
    }

    private long createReward(int cost, int stock) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/v1/rewards")
                        .header(HttpHeaders.AUTHORIZATION, bearer(adminToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name": "Cloth bag", "description": "Reusable shopping bag", "pointsCost": %d, "stock": %d}
                                """.formatted(cost, stock)))
                .andExpect(status().isCreated())
                .andReturn();
        return ((Number) read(result, "$.data.id")).longValue();
    }

    // Recycling at a centre needs a centre, an operator and rates. Here we just add the points directly.
    private void givePoints(int points) {
        jdbc.update("INSERT INTO point_transactions (user_id, type, points, description) VALUES (?, 'EARNED', ?, 'Test points')",
                householdId, points);
    }

    private int stockOf(long rewardId) {
        return jdbc.queryForObject("SELECT stock FROM rewards WHERE id = ?", Integer.class, rewardId);
    }

    @Test
    void householdCannotAddRewards() throws Exception {
        mockMvc.perform(post("/api/v1/rewards")
                        .header(HttpHeaders.AUTHORIZATION, bearer(householdToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\": \"Free stuff\", \"pointsCost\": 1}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void notEnoughPointsChangesNothing() throws Exception {
        long rewardId = createReward(500, 3);
        givePoints(120);

        mockMvc.perform(post("/api/v1/rewards/{id}/redeem", rewardId).header(HttpHeaders.AUTHORIZATION, bearer(householdToken)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("You need 380 more points for this reward"));

        assertThat(stockOf(rewardId)).isEqualTo(3);
        assertThat(jdbc.queryForObject("SELECT count(*) FROM reward_redemptions WHERE user_id = ?", Integer.class, householdId))
                .isZero();
        mockMvc.perform(get("/api/v1/points/me").header(HttpHeaders.AUTHORIZATION, bearer(householdToken)))
                .andExpect(jsonPath("$.data.balance").value(120));
    }

    @Test
    void redeemThenCollectVoucher() throws Exception {
        long rewardId = createReward(500, 3);
        givePoints(800);

        MvcResult redeemed = mockMvc.perform(post("/api/v1/rewards/{id}/redeem", rewardId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(householdToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("ISSUED"))
                .andExpect(jsonPath("$.data.points").value(500))
                .andReturn();
        String voucher = read(redeemed, "$.data.voucherCode");

        assertThat(stockOf(rewardId)).isEqualTo(2);
        mockMvc.perform(get("/api/v1/points/me").header(HttpHeaders.AUTHORIZATION, bearer(householdToken)))
                .andExpect(jsonPath("$.data.balance").value(300))
                .andExpect(jsonPath("$.data.totalEarned").value(800));
        mockMvc.perform(get("/api/v1/points/me/history").header(HttpHeaders.AUTHORIZATION, bearer(householdToken)))
                .andExpect(jsonPath("$.data[0].points").value(-500));

        String collectBody = "{\"voucherCode\": \"" + voucher.toLowerCase() + "\"}";
        mockMvc.perform(post("/api/v1/rewards/redemptions/collect")
                        .header(HttpHeaders.AUTHORIZATION, bearer(adminToken))
                        .contentType(MediaType.APPLICATION_JSON).content(collectBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("COLLECTED"));
        mockMvc.perform(post("/api/v1/rewards/redemptions/collect")
                        .header(HttpHeaders.AUTHORIZATION, bearer(adminToken))
                        .contentType(MediaType.APPLICATION_JSON).content(collectBody))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("This voucher was already used"));
    }

    @Test
    void lastItemCanBeRedeemedOnlyOnce() throws Exception {
        long rewardId = createReward(100, 1);
        givePoints(1000);

        mockMvc.perform(post("/api/v1/rewards/{id}/redeem", rewardId).header(HttpHeaders.AUTHORIZATION, bearer(householdToken)))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/v1/rewards/{id}/redeem", rewardId).header(HttpHeaders.AUTHORIZATION, bearer(householdToken)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Sorry, this reward is out of stock"));
    }
}