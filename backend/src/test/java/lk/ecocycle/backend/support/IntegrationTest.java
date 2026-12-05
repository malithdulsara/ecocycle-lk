package lk.ecocycle.backend.support;

import org.junit.jupiter.api.Tag;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

// Put this on a test class to start the whole backend with a real database (Docker must be running).
// All classes with this annotation share one Spring context and one database container, so they start only once.
// Skip them with:  mvnw test -DexcludedGroups=integration
@Target(ElementType.TYPE)
@Retention(RetentionPolicy.RUNTIME)
// Fixed values here so a JWT_SECRET / ADMIN_EMAIL set on your PC does not change the tests
@SpringBootTest(properties = {
        "app.admin.email=" + ApiTestClient.ADMIN_EMAIL,
        "app.admin.password=" + ApiTestClient.ADMIN_PASSWORD,
        "app.jwt.secret=ecocycle-test-secret-key-0123456789-abcdef",
        "app.notifications.email.enabled=false"
})
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Tag("integration")
public @interface IntegrationTest {
}