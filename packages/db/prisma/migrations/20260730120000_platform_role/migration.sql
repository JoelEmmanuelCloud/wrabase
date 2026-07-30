DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'wrabase_platform') THEN
    CREATE ROLE wrabase_platform NOLOGIN NOSUPERUSER NOBYPASSRLS NOCREATEDB NOCREATEROLE;
  END IF;
END $$;

GRANT wrabase_platform TO wrabase_app;

GRANT USAGE ON SCHEMA public TO wrabase_platform;
GRANT SELECT, INSERT, UPDATE, DELETE ON
  plan,
  support_grant,
  tenant_subscription,
  usage_event,
  usage_period_aggregate,
  platform_invoice,
  collection_attempt
TO wrabase_platform;
REVOKE UPDATE, DELETE ON usage_event FROM wrabase_platform;
