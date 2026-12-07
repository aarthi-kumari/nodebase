import "server-only";

import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  scryptSync,
} from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;
const TAG_LENGTH = 16;
const SALT = "nodebase-credentials";
export const MIN_ENCRYPTION_KEY_LENGTH = 32;

const derivedKeys = new Map<string, Buffer>();

const deriveKey = (secret: string) => {
  let key = derivedKeys.get(secret);
  if (!key) {
    key = scryptSync(secret, SALT, 32);
    derivedKeys.set(secret, key);
  }
  return key;
};

const getEncryptionKey = () => {
  const secret = process.env.CREDENTIALS_ENCRYPTION_KEY;
  if (!secret || secret.length < MIN_ENCRYPTION_KEY_LENGTH) {
    throw new Error(
      `CREDENTIALS_ENCRYPTION_KEY must be set to at least ${MIN_ENCRYPTION_KEY_LENGTH} characters.`,
    );
  }
  return deriveKey(secret);
};

/** Credentials saved before a dedicated key existed were encrypted with the auth secret. */
const getLegacyKey = () => {
  const secret = process.env.BETTER_AUTH_SECRET;
  return secret ? deriveKey(secret) : null;
};

const decryptWithKey = (encoded: string, key: Buffer) => {
  const buffer = Buffer.from(encoded, "base64");
  const iv = buffer.subarray(0, IV_LENGTH);
  const tag = buffer.subarray(IV_LENGTH, IV_LENGTH + TAG_LENGTH);
  const encrypted = buffer.subarray(IV_LENGTH + TAG_LENGTH);

  const decipher = createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);

  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString(
    "utf8",
  );
};

export const encryptCredentialValue = (plainText: string): string => {
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, getEncryptionKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(plainText, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();

  return Buffer.concat([iv, tag, encrypted]).toString("base64");
};

/** `isLegacy` means the value should be re-encrypted with the current key. */
export const decryptCredentialValue = (
  encoded: string,
): { value: string; isLegacy: boolean } => {
  try {
    return { value: decryptWithKey(encoded, getEncryptionKey()), isLegacy: false };
  } catch (error) {
    const legacyKey = getLegacyKey();
    if (!legacyKey) {
      throw error;
    }
    return { value: decryptWithKey(encoded, legacyKey), isLegacy: true };
  }
};

export const getCredentialLastFour = (value: string) =>
  value.length <= 4 ? value : value.slice(-4);
