package lk.ecocycle.backend.issue;

// What went wrong on the road
public enum RouteIssueType {
    TRUCK_BREAKDOWN,  // the truck cannot continue
    ROAD_BLOCKED,     // flooding, road works, fallen tree, ...
    NO_ACCESS,        // gate locked, nobody home, lane too narrow for the truck
    BIN_OVERFLOWING,  // more waste than the truck can take
    WRONG_WASTE,      // waste not separated, or not what was requested
    ILLEGAL_DUMPING,  // dumping seen on the way
    OTHER
}