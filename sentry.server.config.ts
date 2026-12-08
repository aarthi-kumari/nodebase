

import * as Sentry from "@sentry/nextjs";

const isProduction = process.env.NODE_ENV === "production";

Sentry.init({
  dsn: "https://6266e9eeb2bc4c48caaf657673efde0a@o4511387329036288.ingest.us.sentry.io/4511387367768064",

  integrations: [
    // Production forwards only warnings and errors; console.log can carry user payloads.
    Sentry.consoleLoggingIntegration({
      levels: isProduction ? ["warn", "error"] : ["log", "warn", "error"],
    }),
  ],

  tracesSampleRate: isProduction ? 0.1 : 1,

  // Enable logs to be sent to Sentry
  enableLogs: true,

  sendDefaultPii: false,

  // Setting this option to true will print useful information to the console while you're setting up Sentry.
  debug: false,
});
