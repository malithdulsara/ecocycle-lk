package lk.ecocycle.backend.auth;

import lk.ecocycle.backend.config.JwtConfig;
import lk.ecocycle.backend.config.JwtProperties;
import lk.ecocycle.backend.user.Role;
import lk.ecocycle.backend.user.User;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.test.util.ReflectionTestUtils;

import javax.crypto.SecretKey;
import java.time.Duration;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

// Uses the real encoder and decoder from JwtConfig (no Spring context needed)
class JwtServiceImplTest {

    private final JwtProperties properties = new JwtProperties("unit-test-secret-key-0123456789-abcdefgh", 15, 7);
    private final JwtConfig config = new JwtConfig();
    private final SecretKey key = config.jwtSecretKey(properties);
    private final JwtServiceImpl jwtService = new JwtServiceImpl(config.jwtEncoder(key), properties);
    private final JwtDecoder decoder = config.jwtDecoder(key);

    private User driver() {
        User user = new User();
        ReflectionTestUtils.setField(user, "id", 42L);
        user.setEmail("driver@ecocycle.lk");
        user.setRole(Role.DRIVER);
        return user;
    }

    @Test
    void tokenCarriesUserIdEmailAndRole() {
        Jwt jwt = decoder.decode(jwtService.generateAccessToken(driver()));

        assertThat(jwt.getSubject()).isEqualTo("42");
        assertThat(jwt.getClaimAsString("email")).isEqualTo("driver@ecocycle.lk");
        assertThat(jwt.getClaimAsStringList("roles")).isEqualTo(List.of("DRIVER"));
        assertThat(jwt.getClaimAsString("iss")).isEqualTo("ecocycle-lk");
        assertThat(Duration.between(jwt.getIssuedAt(), jwt.getExpiresAt())).isEqualTo(Duration.ofMinutes(15));
        assertThat(jwtService.accessTokenExpirySeconds()).isEqualTo(900);
    }

    @Test
    void tokenSignedWithAnotherSecretIsRejected() {
        JwtProperties other = new JwtProperties("some-other-secret-key-0123456789-zyxwvuts", 15, 7);
        JwtServiceImpl otherService = new JwtServiceImpl(config.jwtEncoder(config.jwtSecretKey(other)), other);
        String forged = otherService.generateAccessToken(driver());

        assertThatThrownBy(() -> decoder.decode(forged)).isInstanceOf(JwtException.class);
    }

    @Test
    void shortSecretIsRefusedAtStartup() {
        JwtProperties weak = new JwtProperties("too-short", 15, 7);

        assertThatThrownBy(() -> config.jwtSecretKey(weak))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("at least 32 characters");
    }
}