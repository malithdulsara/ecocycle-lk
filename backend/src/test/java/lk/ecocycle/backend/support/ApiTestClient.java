package lk.ecocycle.backend.support;

import com.jayway.jsonpath.JsonPath;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Small helpers so the integration tests read like the real app: register, log in, call an API with the token
public final class ApiTestClient {

    // Created by AdminSeeder when the backend starts (see application-dev.yml)
    public static final String ADMIN_EMAIL = "admin@ecocycle.lk";
    public static final String ADMIN_PASSWORD = "Admin@12345";
    public static final String PASSWORD = "Password@123";

    private ApiTestClient() {
    }

    // A new email every time, so tests never clash with each other
    public static String uniqueEmail(String name) {
        return name + "-" + UUID.randomUUID().toString().substring(0, 8) + "@test.lk";
    }

    public static String registerJson(String fullName, String email, String password) {
        return """
                {"fullName": "%s", "email": "%s", "password": "%s"}
                """.formatted(fullName, email, password);
    }

    public static String loginJson(String email, String password) {
        return """
                {"email": "%s", "password": "%s"}
                """.formatted(email, password);
    }

    // Registers a new household and returns the whole JSON response
    public static String registerHousehold(MockMvc mockMvc, String email) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerJson("Test Household", email, PASSWORD)))
                .andExpect(status().isCreated())
                .andReturn();
        return result.getResponse().getContentAsString();
    }

    // Logs in and returns the access token
    public static String login(MockMvc mockMvc, String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginJson(email, password)))
                .andExpect(status().isOk())
                .andReturn();
        return read(result, "$.data.accessToken");
    }

    public static String bearer(String accessToken) {
        return "Bearer " + accessToken;
    }

    public static <T> T read(MvcResult result, String path) throws Exception {
        return JsonPath.read(result.getResponse().getContentAsString(), path);
    }

    public static <T> T read(String json, String path) {
        return JsonPath.read(json, path);
    }
}