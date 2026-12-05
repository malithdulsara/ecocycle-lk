package lk.ecocycle.backend.recycling;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;

// Plain JUnit test: no Spring, no database. Runs in milliseconds.
class PointsCalculatorTest {

    @ParameterizedTest(name = "{0} kg x {1} pts/kg x {2} = {3} points")
    @CsvSource({
            "2.35, 10, 1.5, 35",   // 35.25 -> rounds down
            "1.00, 10, 1.0, 10",
            "0.99, 10, 1.0, 9",    // never rounds up
            "0.05, 10, 1.0, 0",    // too small for one point
            "12.50, 8, 2.0, 200",  // campaign doubles the points
            "0, 10, 1.0, 0"
    })
    void pointsAreRoundedDown(String weight, String rate, String multiplier, int expected) {
        int points = PointsCalculator.points(new BigDecimal(weight), new BigDecimal(rate), new BigDecimal(multiplier));

        assertThat(points).isEqualTo(expected);
    }

    @Test
    @DisplayName("Large but realistic drop-offs do not overflow")
    void largeDropOff() {
        int points = PointsCalculator.points(new BigDecimal("999999.99"), new BigDecimal("100"), new BigDecimal("3"));

        assertThat(points).isEqualTo(299_999_997);
    }
}