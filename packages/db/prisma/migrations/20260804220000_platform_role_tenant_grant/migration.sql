-- 20260730120000_platform_role granted wrabase_platform SELECT/INSERT/UPDATE/DELETE on the
-- seven platform tables but never granted it anything on "tenant" itself. SET LOCAL ROLE
-- wrabase_platform switches the session's effective privileges entirely to that role's own
-- grants (it does not additionally inherit wrabase_app's grants), so platform-level tenant
-- lifecycle actions (suspend/reactivate for dunning) could not read or update the tenant row
-- at all. Read-only for support/billing lookups plus UPDATE for status changes; tenant
-- creation stays exclusively on the provisioning endpoint (wrabase_app), so INSERT/DELETE
-- are deliberately not granted here.
GRANT SELECT, UPDATE ON "tenant" TO wrabase_platform;
