-- stage_instance rows are opened on stage entry (enteredAt, exitedAt NULL) and
-- closed out in place (exitedAt, outcome, actingUserId, comment) by the workflow
-- engine when the case leaves that stage. The blanket UPDATE revoke applied by
-- 20260730111644_rls_and_roles treated it like the pure append-only logs
-- (dispatch_audit, routing_event) but stage_instance's own two-phase field set
-- (enter now, close out later on the same row) requires UPDATE from the app role.
-- DELETE stays revoked: history rows are never removed, only closed out once.
GRANT UPDATE ON "stage_instance" TO wrabase_app;
