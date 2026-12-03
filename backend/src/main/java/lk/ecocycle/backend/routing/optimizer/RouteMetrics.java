package lk.ecocycle.backend.routing.optimizer;

// Length and driving + loading time of one truck's route
public record RouteMetrics(int distanceM, int minutes) {

    public static final RouteMetrics ZERO = new RouteMetrics(0, 0);

    public RouteMetrics plus(RouteMetrics other) {
        return new RouteMetrics(distanceM + other.distanceM, minutes + other.minutes);
    }
}