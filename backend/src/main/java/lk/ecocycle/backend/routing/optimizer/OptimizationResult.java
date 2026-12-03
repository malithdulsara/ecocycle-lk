package lk.ecocycle.backend.routing.optimizer;

import java.util.List;

// routes.get(t) = the stop numbers (indexes in the problem's stop list) of truck t, in driving order.
// unassigned = stops no truck could fit in (capacity or shift length).
public record OptimizationResult(List<List<Integer>> routes, List<Integer> unassigned) {
}