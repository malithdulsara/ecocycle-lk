-- Every photo a user asked the AI about (SRS: classification log)
CREATE TABLE classifications (
    id                 BIGSERIAL PRIMARY KEY,
    user_id            BIGINT       NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    photo_file_name    VARCHAR(100) NOT NULL,
    -- What the AI said
    predicted_type_id  BIGINT       NOT NULL REFERENCES waste_types (id),
    item_label         VARCHAR(50)  NOT NULL, -- the model's own class, e.g. "green-glass"
    item_name          VARCHAR(100) NOT NULL, -- shown to the user, e.g. "Green glass"
    confidence         NUMERIC(5, 4) NOT NULL, -- 0.0000 to 1.0000
    model_version      VARCHAR(50)  NOT NULL,
    -- What the user said is right (NULL = no answer from the user)
    corrected_type_id  BIGINT REFERENCES waste_types (id),
    -- The user agreed that the photo can be used to train the next model
    share_for_training BOOLEAN      NOT NULL DEFAULT FALSE,
    feedback_at        TIMESTAMPTZ,
    created_at         TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_classifications_user ON classifications (user_id, created_at);
CREATE INDEX idx_classifications_created ON classifications (created_at);