-- In-app notifications (the bell). Email and SMS copies are sent from the same row.
CREATE TABLE notifications (
    id         BIGSERIAL PRIMARY KEY,
    user_id    BIGINT       NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    -- COLLECTION_REMINDER, SCHEDULE_CHANGE, PICKUP_UPDATE, COMPLAINT_UPDATE, POINTS, NEW_TASK
    type       VARCHAR(30)  NOT NULL,
    title      VARCHAR(120) NOT NULL,
    message    VARCHAR(500) NOT NULL,
    link       VARCHAR(200), -- page to open in the web app, e.g. "/my-requests"
    read_at    TIMESTAMPTZ,  -- NULL = not read yet
    created_at TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_notifications_user ON notifications (user_id, created_at DESC);
CREATE INDEX idx_notifications_unread ON notifications (user_id) WHERE read_at IS NULL;

-- How each user wants to be told. No row = every channel on.
CREATE TABLE notification_preferences (
    user_id              BIGINT      PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
    email_enabled        BOOLEAN     NOT NULL DEFAULT TRUE,
    sms_enabled          BOOLEAN     NOT NULL DEFAULT TRUE,
    collection_reminders BOOLEAN     NOT NULL DEFAULT TRUE, -- "collection tomorrow" every evening
    updated_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- One row per evening the collection reminders went out, so they are never sent twice
CREATE TABLE collection_reminder_runs (
    collection_date DATE        PRIMARY KEY,
    sent_count      INT         NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);