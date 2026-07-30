DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'wrabase_app') THEN
    CREATE ROLE wrabase_app LOGIN PASSWORD 'wrabase_app_dev_password' NOSUPERUSER NOBYPASSRLS NOCREATEDB NOCREATEROLE;
  END IF;
END $$;

GRANT CONNECT ON DATABASE wrabase TO wrabase_app;
GRANT USAGE ON SCHEMA public TO wrabase_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO wrabase_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO wrabase_app;

REVOKE ALL ON plan FROM wrabase_app;
REVOKE ALL ON support_grant FROM wrabase_app;
REVOKE ALL ON tenant_subscription FROM wrabase_app;
REVOKE ALL ON usage_event FROM wrabase_app;
REVOKE ALL ON usage_period_aggregate FROM wrabase_app;
REVOKE ALL ON platform_invoice FROM wrabase_app;
REVOKE ALL ON collection_attempt FROM wrabase_app;

REVOKE UPDATE, DELETE ON dispatch_audit FROM wrabase_app;
REVOKE UPDATE, DELETE ON stage_instance FROM wrabase_app;
REVOKE UPDATE, DELETE ON routing_event FROM wrabase_app;
REVOKE UPDATE, DELETE ON clearance_stage_history FROM wrabase_app;
REVOKE UPDATE, DELETE ON shipment_status_remark FROM wrabase_app;
REVOKE UPDATE, DELETE ON document_export_log FROM wrabase_app;

DO $$
DECLARE
  tbl text;
  platform_tables text[] := ARRAY[
    'tenant', 'plan', 'support_grant', 'tenant_subscription',
    'usage_event', 'usage_period_aggregate', 'platform_invoice', 'collection_attempt'
  ];
BEGIN
  FOR tbl IN
    SELECT table_name FROM information_schema.columns
    WHERE table_schema = 'public' AND column_name = 'tenantId'
      AND table_name <> ALL(platform_tables)
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', tbl);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', tbl);
    EXECUTE format('DROP POLICY IF EXISTS tenant_isolation ON %I', tbl);
    EXECUTE format(
      'CREATE POLICY tenant_isolation ON %I USING ("tenantId" = current_setting(''app.current_tenant_id'')::uuid)',
      tbl
    );
  END LOOP;
END $$;

CREATE UNIQUE INDEX vendor_profit_share_config_one_active_per_tenant
  ON vendor_profit_share_config ("tenantId")
  WHERE active = true;
