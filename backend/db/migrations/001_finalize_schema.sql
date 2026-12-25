BEGIN;

CREATE TABLE IF NOT EXISTS public.scraping_errors (
    id BIGSERIAL PRIMARY KEY,
    user_id TEXT NOT NULL,
    error_type TEXT NOT NULL,
    error_message TEXT NOT NULL,
    additional_details JSONB DEFAULT '{}',
    consecutive_failure_count INTEGER DEFAULT 1,
    should_suspend_scraping BOOLEAN DEFAULT FALSE,
    occurred_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.notification_dedup (
    id BIGSERIAL PRIMARY KEY,
    notification_id TEXT NOT NULL UNIQUE,
    user_id TEXT NOT NULL,
    notification_type TEXT NOT NULL,
    content_hash TEXT NOT NULL,
    sent_at BIGINT NOT NULL
);

ALTER TABLE public.user_credentials
    ADD COLUMN IF NOT EXISTS scraping_suspended BOOLEAN DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS suspension_reason TEXT,
    ADD COLUMN IF NOT EXISTS suspended_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS notification_personality TEXT;
ALTER TABLE public.user_credentials
    ALTER COLUMN notification_personality SET DEFAULT 'default';

DO $migration$
BEGIN
    IF NOT EXISTS (
        SELECT FROM pg_constraint WHERE conname = 'user_credentials_notification_personality_check'
        AND conrelid = 'public.user_credentials'::regclass
    ) THEN
        ALTER TABLE public.user_credentials ADD CONSTRAINT user_credentials_notification_personality_check
            CHECK (notification_personality IN ('default', 'aggressive', 'lock-in', 'cute'));
    END IF;
END
$migration$;

CREATE INDEX IF NOT EXISTS scrape_history_user_scraped_at_idx
    ON public.scrape_history (user_id, scraped_at DESC);
CREATE INDEX IF NOT EXISTS scraping_errors_user_occurred_at_idx
    ON public.scraping_errors (user_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS notification_dedup_sent_at_idx ON public.notification_dedup (sent_at);
CREATE INDEX IF NOT EXISTS notification_dedup_user_id_idx ON public.notification_dedup (user_id);

-- Preserve the first sent reminder if pre-migration jobs produced duplicates.
LOCK TABLE public.sent_reminders IN SHARE ROW EXCLUSIVE MODE;
WITH duplicates AS (
    SELECT ctid, row_number() OVER (PARTITION BY user_id, task_identifier ORDER BY sent_at, ctid) AS attempt
    FROM public.sent_reminders
)
DELETE FROM public.sent_reminders AS reminder USING duplicates
WHERE reminder.ctid = duplicates.ctid AND duplicates.attempt > 1;

DO $migration$
BEGIN
    IF NOT EXISTS (
        SELECT FROM pg_constraint WHERE conname = 'sent_reminders_user_task_unique'
        AND conrelid = 'public.sent_reminders'::regclass
    ) THEN
        ALTER TABLE public.sent_reminders ADD CONSTRAINT sent_reminders_user_task_unique UNIQUE (user_id, task_identifier);
    END IF;
END
$migration$;

CREATE OR REPLACE VIEW public.user_error_summary
WITH (security_invoker = true) AS
SELECT user_id,
       count(*) AS total_errors,
       count(*) FILTER (WHERE error_type NOT IN ('success', 'manual_reset')) AS actual_errors,
       max(CASE WHEN error_type NOT IN ('success', 'manual_reset') THEN consecutive_failure_count ELSE 0 END) AS max_consecutive_failures,
       max(occurred_at) FILTER (WHERE error_type NOT IN ('success', 'manual_reset')) AS last_error_at,
       array_agg(DISTINCT error_type) FILTER (WHERE error_type NOT IN ('success', 'manual_reset')) AS error_types
FROM public.scraping_errors
GROUP BY user_id;

-- Keep this threshold synchronized with backend/utils/error_tracker.py.
CREATE OR REPLACE FUNCTION public.should_suspend_user_scraping(p_user_id TEXT)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $function$
    SELECT coalesce((
        SELECT consecutive_failure_count >= 6 AND error_type NOT IN ('success', 'manual_reset')
        FROM public.scraping_errors
        WHERE user_id::text = p_user_id
        ORDER BY occurred_at DESC, id DESC LIMIT 1
    ), false);
$function$;

CREATE OR REPLACE FUNCTION public.get_user_error_summary(p_user_id TEXT)
RETURNS TABLE (
    user_id TEXT, total_errors BIGINT, actual_errors BIGINT, max_consecutive_failures INTEGER,
    last_error_at TIMESTAMPTZ, error_types TEXT[], should_suspend_scraping BOOLEAN
) LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $function$
    SELECT s.user_id::text, s.total_errors, s.actual_errors, s.max_consecutive_failures,
           s.last_error_at, s.error_types, public.should_suspend_user_scraping(p_user_id)
    FROM public.user_error_summary AS s
    WHERE s.user_id::text = p_user_id;
$function$;

DO $migration$
DECLARE
    app_table TEXT;
BEGIN
    FOREACH app_table IN ARRAY ARRAY[
        'users', 'user_credentials', 'scrape_history', 'scraping_errors', 'sent_reminders', 'notification_dedup'
    ] LOOP
        EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', app_table);
        EXECUTE format('DROP POLICY IF EXISTS unishark_deny_all ON public.%I', app_table);
        EXECUTE format(
            'CREATE POLICY unishark_deny_all ON public.%I AS RESTRICTIVE FOR ALL TO PUBLIC USING (false) WITH CHECK (false)',
            app_table
        );
        EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO service_role', app_table);
    END LOOP;
END
$migration$;

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO service_role;
REVOKE ALL ON public.user_error_summary FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.get_user_error_summary(TEXT),
    public.should_suspend_user_scraping(TEXT) FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.user_error_summary TO service_role;
GRANT EXECUTE ON FUNCTION public.get_user_error_summary(TEXT),
    public.should_suspend_user_scraping(TEXT) TO service_role;

NOTIFY pgrst, 'reload schema';
COMMIT;
