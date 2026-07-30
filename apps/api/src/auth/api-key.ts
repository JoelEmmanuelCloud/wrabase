import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const KEY_PREFIX = "wrab_";
const UUID_LENGTH = 36;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SALT_BYTES = 16;
const KEY_LENGTH = 64;

export function generateApiKey(tenantId: string): { plaintext: string; hash: string } {
  const secret = randomBytes(32).toString("base64url");
  const plaintext = `${KEY_PREFIX}${tenantId}_${secret}`;
  const hash = hashApiKey(plaintext);
  return { plaintext, hash };
}

export function parseApiKeyTenantId(plaintext: string): string | undefined {
  if (!plaintext.startsWith(KEY_PREFIX)) {
    return undefined;
  }
  const tenantId = plaintext.slice(KEY_PREFIX.length, KEY_PREFIX.length + UUID_LENGTH);
  const separator = plaintext.charAt(KEY_PREFIX.length + UUID_LENGTH);
  if (separator !== "_" || !UUID_PATTERN.test(tenantId)) {
    return undefined;
  }
  return tenantId;
}

export function hashApiKey(plaintext: string): string {
  const salt = randomBytes(SALT_BYTES);
  const derived = scryptSync(plaintext, salt, KEY_LENGTH);
  return `${salt.toString("hex")}:${derived.toString("hex")}`;
}

export function verifyApiKey(plaintext: string, stored: string): boolean {
  const [saltHex, hashHex] = stored.split(":");
  if (!saltHex || !hashHex) {
    return false;
  }
  const salt = Buffer.from(saltHex, "hex");
  const expected = Buffer.from(hashHex, "hex");
  const actual = scryptSync(plaintext, salt, expected.length);
  return timingSafeEqual(actual, expected);
}
