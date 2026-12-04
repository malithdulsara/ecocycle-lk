-- Step 17: analytics dashboard
-- The dashboard filters these tables by date. These indexes keep it fast as the data grows.

CREATE INDEX IF NOT EXISTS idx_complaints_ward_created ON complaints (ward_id, created_at);
CREATE INDEX IF NOT EXISTS idx_drop_offs_created ON drop_offs (created_at);
CREATE INDEX IF NOT EXISTS idx_route_stops_completed ON route_stops (completed_at) WHERE completed_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_pickup_requests_completed ON pickup_requests (completed_at) WHERE status = 'COMPLETED';
CREATE INDEX IF NOT EXISTS idx_routes_ward_date ON collection_routes (ward_id, route_date);
CREATE INDEX IF NOT EXISTS idx_route_plans_ward_date ON route_plans (ward_id, plan_date);
CREATE INDEX IF NOT EXISTS idx_redemptions_created ON reward_redemptions (created_at);