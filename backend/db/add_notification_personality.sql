ALTER TABLE user_credentials
ADD COLUMN IF NOT EXISTS notification_personality TEXT DEFAULT 'default'
CHECK (notification_personality IN ('default', 'aggressive', 'lock-in', 'cute'));
