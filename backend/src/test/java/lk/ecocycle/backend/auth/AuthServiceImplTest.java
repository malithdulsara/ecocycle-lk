package lk.ecocycle.backend.auth;

import lk.ecocycle.backend.auth.dto.AuthResponse;
import lk.ecocycle.backend.auth.dto.LoginRequest;
import lk.ecocycle.backend.auth.dto.RegisterRequest;
import lk.ecocycle.backend.common.exception.BadRequestException;
import lk.ecocycle.backend.common.exception.UnauthorizedException;
import lk.ecocycle.backend.config.JwtProperties;
import lk.ecocycle.backend.user.Role;
import lk.ecocycle.backend.user.User;
import lk.ecocycle.backend.user.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

// Unit test with Mockito: the repositories, password encoder and JWT service are fakes,
// so we only test the rules inside AuthServiceImpl.
@ExtendWith(MockitoExtension.class)
class AuthServiceImplTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private RefreshTokenRepository refreshTokenRepository;
    @Mock
    private PasswordEncoder passwordEncoder;
    @Mock
    private JwtService jwtService;

    private AuthServiceImpl authService;

    @BeforeEach
    void setUp() {
        JwtProperties properties = new JwtProperties("not-used-in-this-test", 15, 7);
        authService = new AuthServiceImpl(userRepository, refreshTokenRepository, passwordEncoder, jwtService, properties);
    }

    private static User user(long id, String email, Role role) {
        User user = new User();
        ReflectionTestUtils.setField(user, "id", id);
        user.setFullName("Nimal Perera");
        user.setEmail(email);
        user.setPasswordHash("hashed");
        user.setRole(role);
        return user;
    }

    private void tokensWork() {
        when(jwtService.generateAccessToken(any(User.class))).thenReturn("access-token");
        when(jwtService.accessTokenExpirySeconds()).thenReturn(900L);
    }

    @Nested
    class Register {

        @Test
        void createsHouseholdWithCleanEmailAndHashedPassword() {
            tokensWork();
            when(userRepository.existsByEmail("nimal@example.com")).thenReturn(false);
            when(passwordEncoder.encode("Secret@123")).thenReturn("bcrypt-hash");

            AuthResponse response = authService.register(
                    new RegisterRequest("  Nimal Perera ", "  Nimal@Example.COM ", null, "Secret@123", "si"));

            ArgumentCaptor<User> saved = ArgumentCaptor.forClass(User.class);
            verify(userRepository).save(saved.capture());
            assertThat(saved.getValue().getEmail()).isEqualTo("nimal@example.com");
            assertThat(saved.getValue().getFullName()).isEqualTo("Nimal Perera");
            assertThat(saved.getValue().getPasswordHash()).isEqualTo("bcrypt-hash");
            assertThat(saved.getValue().getRole()).isEqualTo(Role.HOUSEHOLD);
            assertThat(saved.getValue().getPreferredLanguage()).isEqualTo("si");

            assertThat(response.accessToken()).isEqualTo("access-token");
            assertThat(response.refreshToken()).isNotBlank();
            assertThat(response.tokenType()).isEqualTo("Bearer");
            assertThat(response.expiresIn()).isEqualTo(900L);
            verify(refreshTokenRepository).save(any(RefreshToken.class));
        }

        @Test
        void rejectsEmailThatIsAlreadyUsed() {
            when(userRepository.existsByEmail("nimal@example.com")).thenReturn(true);

            assertThatThrownBy(() -> authService.register(
                    new RegisterRequest("Nimal", "nimal@example.com", null, "Secret@123", null)))
                    .isInstanceOf(BadRequestException.class)
                    .hasMessageContaining("email already exists");
            verify(userRepository, never()).save(any());
        }

        @Test
        void rejectsPhoneThatIsAlreadyUsed() {
            when(userRepository.existsByEmail("nimal@example.com")).thenReturn(false);
            when(userRepository.existsByPhone("0771234567")).thenReturn(true);

            assertThatThrownBy(() -> authService.register(
                    new RegisterRequest("Nimal", "nimal@example.com", "0771234567", "Secret@123", null)))
                    .isInstanceOf(BadRequestException.class)
                    .hasMessageContaining("phone number already exists");
        }
    }

    @Nested
    class Login {

        @Test
        void returnsTokensForCorrectPassword() {
            tokensWork();
            User user = user(5, "nimal@example.com", Role.HOUSEHOLD);
            when(userRepository.findByEmail("nimal@example.com")).thenReturn(Optional.of(user));
            when(passwordEncoder.matches("Secret@123", "hashed")).thenReturn(true);

            AuthResponse response = authService.login(new LoginRequest("NIMAL@example.com", "Secret@123"));

            assertThat(response.user().id()).isEqualTo(5L);
            assertThat(response.user().role()).isEqualTo("HOUSEHOLD");
        }

        @Test
        void sameMessageForWrongPasswordAndUnknownEmail() {
            User user = user(5, "nimal@example.com", Role.HOUSEHOLD);
            when(userRepository.findByEmail("nimal@example.com")).thenReturn(Optional.of(user));
            when(passwordEncoder.matches("wrong", "hashed")).thenReturn(false);
            when(userRepository.findByEmail("nobody@example.com")).thenReturn(Optional.empty());

            // The same message, so nobody can find out which emails have accounts
            assertThatThrownBy(() -> authService.login(new LoginRequest("nimal@example.com", "wrong")))
                    .isInstanceOf(UnauthorizedException.class)
                    .hasMessage("Invalid email or password");
            assertThatThrownBy(() -> authService.login(new LoginRequest("nobody@example.com", "wrong")))
                    .isInstanceOf(UnauthorizedException.class)
                    .hasMessage("Invalid email or password");
        }

        @Test
        void disabledAccountCannotLogIn() {
            User user = user(5, "nimal@example.com", Role.HOUSEHOLD);
            user.setEnabled(false);
            when(userRepository.findByEmail("nimal@example.com")).thenReturn(Optional.of(user));
            when(passwordEncoder.matches("Secret@123", "hashed")).thenReturn(true);

            assertThatThrownBy(() -> authService.login(new LoginRequest("nimal@example.com", "Secret@123")))
                    .isInstanceOf(UnauthorizedException.class)
                    .hasMessageContaining("disabled");
        }
    }

    @Nested
    class Refresh {

        private RefreshToken token(User user, Instant expiresAt, boolean revoked) {
            RefreshToken token = new RefreshToken();
            token.setToken("old-refresh");
            token.setUser(user);
            token.setExpiresAt(expiresAt);
            token.setRevoked(revoked);
            return token;
        }

        @Test
        void usesUpOldTokenAndGivesNewOne() {
            tokensWork();
            RefreshToken old = token(user(5, "a@b.lk", Role.HOUSEHOLD), Instant.now().plus(1, ChronoUnit.DAYS), false);
            when(refreshTokenRepository.findByToken("old-refresh")).thenReturn(Optional.of(old));

            AuthResponse response = authService.refresh("old-refresh");

            assertThat(old.isRevoked()).isTrue();
            assertThat(response.refreshToken()).isNotEqualTo("old-refresh");
        }

        @Test
        void rejectsExpiredToken() {
            RefreshToken old = token(user(5, "a@b.lk", Role.HOUSEHOLD), Instant.now().minusSeconds(60), false);
            when(refreshTokenRepository.findByToken("old-refresh")).thenReturn(Optional.of(old));

            assertThatThrownBy(() -> authService.refresh("old-refresh"))
                    .isInstanceOf(UnauthorizedException.class);
        }

        @Test
        void rejectsTokenThatWasAlreadyUsed() {
            RefreshToken old = token(user(5, "a@b.lk", Role.HOUSEHOLD), Instant.now().plus(1, ChronoUnit.DAYS), true);
            when(refreshTokenRepository.findByToken("old-refresh")).thenReturn(Optional.of(old));

            assertThatThrownBy(() -> authService.refresh("old-refresh"))
                    .isInstanceOf(UnauthorizedException.class);
        }

        @Test
        void rejectsUnknownToken() {
            when(refreshTokenRepository.findByToken("made-up")).thenReturn(Optional.empty());

            assertThatThrownBy(() -> authService.refresh("made-up"))
                    .isInstanceOf(UnauthorizedException.class)
                    .hasMessage("Invalid refresh token");
        }
    }

    @Test
    void logoutRevokesTheToken() {
        RefreshToken token = new RefreshToken();
        when(refreshTokenRepository.findByToken("abc")).thenReturn(Optional.of(token));

        authService.logout("abc");

        assertThat(token.isRevoked()).isTrue();
    }
}