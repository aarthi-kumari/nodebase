import { MIN_ENCRYPTION_KEY_LENGTH } from "@/lib/credentials-crypto";

const REQUIRED_IN_PRODUCTION = [
  "DATABASE_URL",
  "BETTER_AUTH_SECRET",
  "BETTER_AUTH_URL",
  "NEXT_PUBLIC_APP_URL",
  "CREDENTIALS_ENCRYPTION_KEY",
  "INNGEST_SIGNING_KEY",
  "INNGEST_EVENT_KEY",
  "POLAR_ACCESS_TOKEN",
  "POLAR_SUCCESS_URL",
] as const;

/** Fails server start instead of running with an unsafe or half-configured production setup. */
export const assertProductionEnv = () => {
  const problems: string[] = REQUIRED_IN_PRODUCTION.filter(
    (name) => !process.env[name],
  ).map((name) => `${name} is not set`);

  const encryptionKey = process.env.CREDENTIALS_ENCRYPTION_KEY;
  if (encryptionKey && encryptionKey.length < MIN_ENCRYPTION_KEY_LENGTH) {
    problems.push(`CREDENTIALS_ENCRYPTION_KEY must be at least ${MIN_ENCRYPTION_KEY_LENGTH} characters`);
  }
  if (encryptionKey && encryptionKey === process.env.BETTER_AUTH_SECRET) {
    problems.push("CREDENTIALS_ENCRYPTION_KEY must differ from BETTER_AUTH_SECRET");
  }
  // Dev mode disables request signature checks on /api/inngest.
  if (process.env.INNGEST_DEV) {
    problems.push("INNGEST_DEV must not be set in production");
  }
  if (process.env.ALLOW_PRIVATE_NETWORK_REQUESTS === "true") {
    problems.push("ALLOW_PRIVATE_NETWORK_REQUESTS must not be enabled in production");
  }

  if (problems.length > 0) {
    throw new Error(`Unsafe production configuration:\n- ${problems.join("\n- ")}`);
  }
};
