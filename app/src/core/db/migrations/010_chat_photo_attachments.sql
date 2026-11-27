ALTER TABLE conversation_message ADD COLUMN local_image_uri TEXT;
ALTER TABLE conversation_message ADD COLUMN cloud_image_path TEXT;
ALTER TABLE conversation_message ADD COLUMN scan_summary TEXT;

CREATE TABLE IF NOT EXISTS chat_photo_quota_cache (
  account_id       TEXT PRIMARY KEY,
  last_uploaded_at TEXT NOT NULL,
  reset_at         TEXT NOT NULL
);
