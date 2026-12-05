package lk.ecocycle.backend.support;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.context.annotation.Bean;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.utility.DockerImageName;

// Starts a throw-away PostGIS database in Docker for the integration tests.
// It is the same image as docker-compose.yml, so Flyway runs every migration (V1 to V14) on it.
// @ServiceConnection points spring.datasource at this container, so your own dev database is never touched.
@TestConfiguration(proxyBeanMethods = false)
public class TestcontainersConfiguration {

    private static final DockerImageName POSTGIS = DockerImageName.parse("postgis/postgis:16-3.4")
            .asCompatibleSubstituteFor("postgres");

    @Bean
    @ServiceConnection
    PostgreSQLContainer postgresContainer() {
        return new PostgreSQLContainer(POSTGIS)
                .withDatabaseName("ecocycle_test")
                .withUsername("ecocycle")
                .withPassword("ecocycle");
    }
}