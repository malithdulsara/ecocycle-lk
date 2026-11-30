-- Phones that get push notifications from the mobile app. One row per phone (Expo push token).
CREATE TABLE push_devices (
    id           BIGSERIAL PRIMARY KEY,
    user_id      BIGINT       NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    token        VARCHAR(200) NOT NULL UNIQUE, -- e.g. "ExponentPushToken[xxxxxxxx]"
    platform     VARCHAR(20)  NOT NULL,        -- android or ios
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    last_seen_at TIMESTAMPTZ  NOT NULL DEFAULT now() -- the last time the app registered it
);

CREATE INDEX idx_push_devices_user ON push_devices (user_id);