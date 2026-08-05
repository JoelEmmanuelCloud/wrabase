import path from "node:path";
import dotenv from "dotenv";

dotenv.config({ path: path.resolve(__dirname, "..", ".env") });

function setDefault(key: string, value: string) {
  if (!process.env[key]) {
    process.env[key] = value;
  }
}

setDefault("SESSION_JWT_SECRET", "dev-only-session-secret-change-me");
setDefault("PLATFORM_PROVISION_KEY", "dev-only-platform-key-change-me");
setDefault("WORKOS_API_KEY", "sk_dev_placeholder_replace_with_real_workos_key");
setDefault("WORKOS_CLIENT_ID", "client_dev_placeholder_replace_with_real_workos_client_id");
setDefault("REDIS_URL", "redis://localhost:6379");
setDefault("API_PORT", "4000");
setDefault("API_PUBLIC_URL", "http://localhost:4000");
setDefault("WEB_APP_URL", "http://localhost:3000");
setDefault("NODE_ENV", "development");
