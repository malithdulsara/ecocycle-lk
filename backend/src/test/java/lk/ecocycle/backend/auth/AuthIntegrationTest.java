package lk.ecocycle.backend.auth;

import lk.ecocycle.backend.support.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static lk.ecocycle.backend.support.ApiTestClient.ADMIN_EMAIL;
import static lk.ecocycle.backend.support.ApiTestClient.ADMIN_PASSWORD;
import static lk.ecocycle.backend.support.ApiTestClient.PASSWORD;
import static lk.ecocycle.backend.support.ApiTestClient.bearer;
import static lk.ecocycle.backend.support.ApiTestClient.login;
import static lk.ecocycle.backend.support.ApiTestClient.loginJson;
import static lk.ecocycle.backend.support.ApiTestClient.read;
import static lk.ecocycle.backend.support.ApiTestClient.registerHousehold;
import static lk.ecocycle.backend.support.ApiTestClient.registerJson;
import static lk.ecocycle.backend.support.ApiTestClient.uniqueEmail;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// The real backend (security, validation, JPA, Flyway) on a real PostGIS database in Docker.
// Requests go through MockMvc, so no port is opened.
@IntegrationTest
class AuthIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void registerThenLoginThenReadMyProfile() throws Exception {
        String email = uniqueEmail("nimal");

        String registered = registerHousehold(mockMvc, email);
        assertThat(read(registered, "$.data.user.role").toString()).isEqualTo("HOUSEHOLD");
        assertThat(read(registered, "$.data.tokenType").toString()).isEqualTo("Bearer");

        String token = login(mockMvc, email.toUpperCase(), PASSWORD); // email is not case sensitive

        mockMvc.perform(get("/api/v1/users/me").header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.email").value(email))
                .andExpect(jsonPath("$.data.fullName").value("Test Household"));
    }

    @Test
    void sameEmailCannotRegisterTwice() throws Exception {
        String email = uniqueEmail("twice");
        registerHousehold(mockMvc, email);

        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerJson("Someone Else", email, PASSWORD)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value("An account with this email already exists"));
    }

    @Test
    void invalidRegisterShowsFieldErrors() throws Exception {
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerJson("", "not-an-email", "short")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Validation failed"))
                .andExpect(jsonPath("$.data.fullName").value("Full name is required"))
                .andExpect(jsonPath("$.data.email").value("Email is not valid"))
                .andExpect(jsonPath("$.data.password").value("Password must be 8 to 72 characters"));
    }

    @Test
    void wrongPasswordGets401() throws Exception {
        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginJson(ADMIN_EMAIL, "wrong-password")))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Invalid email or password"));
    }

    @Test
    void protectedApiNeedsAToken() throws Exception {
        mockMvc.perform(get("/api/v1/users/me"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/users/me").header(HttpHeaders.AUTHORIZATION, "Bearer made.up.token"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void householdCannotOpenAdminApi() throws Exception {
        String email = uniqueEmail("curious");
        registerHousehold(mockMvc, email);
        String householdToken = login(mockMvc, email, PASSWORD);
        String adminToken = login(mockMvc, ADMIN_EMAIL, ADMIN_PASSWORD);

        mockMvc.perform(get("/api/v1/users").header(HttpHeaders.AUTHORIZATION, bearer(householdToken)))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/users").header(HttpHeaders.AUTHORIZATION, bearer(adminToken)))
                .andExpect(status().isOk());
    }

    @Test
    void refreshTokenWorksOnlyOnce() throws Exception {
        String registered = registerHousehold(mockMvc, uniqueEmail("refresh"));
        String refreshToken = read(registered, "$.data.refreshToken");
        String body = "{\"refreshToken\": \"" + refreshToken + "\"}";

        mockMvc.perform(post("/api/v1/auth/refresh").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.accessToken").isNotEmpty());

        // Used up: a stolen old refresh token is useless
        mockMvc.perform(post("/api/v1/auth/refresh").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void logoutEndsTheRefreshToken() throws Exception {
        String registered = registerHousehold(mockMvc, uniqueEmail("logout"));
        String body = "{\"refreshToken\": \"" + read(registered, "$.data.refreshToken") + "\"}";

        mockMvc.perform(post("/api/v1/auth/logout").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/v1/auth/refresh").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isUnauthorized());
    }
}