package lk.ecocycle.backend;

import lk.ecocycle.backend.support.IntegrationTest;
import org.junit.jupiter.api.Test;

// Starts the whole backend on a fresh PostGIS database (Testcontainers).
// Fails if a Flyway migration is broken or an entity does not match its table (ddl-auto: validate).
@IntegrationTest
class BackendApplicationTests {

    @Test
    void contextLoads() {
    }

}