-- The documented SharePoint export flow (documents-notifications.md) is app-only OAuth2
-- client-credentials against Microsoft Graph, requiring the Azure AD directory (tenant) ID
-- as part of the token endpoint URL (https://login.microsoftonline.com/{azureTenantId}/oauth2/v2.0/token) —
-- distinct from clientId (the app registration ID). The committed schema only had clientId,
-- so the token exchange could never actually be constructed. No rows exist yet for this
-- brand-new feature, so a NOT NULL column is safe to add directly.
ALTER TABLE "sharepoint_export_config" ADD COLUMN     "azureTenantId" TEXT NOT NULL;
