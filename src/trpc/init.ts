import { auth } from '@/lib/auth';
import { polarClient } from '@/lib/polar';
import * as Sentry from '@sentry/nextjs';
import { headers } from 'next/headers';
import { initTRPC, TRPCError} from '@trpc/server';
import { cache } from 'react';
import { ZodError } from 'zod';

export const createTRPCContext = cache(async () => {
  /**
   * @see: https://trpc.io/docs/server/context
   */
  return {};
});

const GENERIC_ERROR_MESSAGE = "Something went wrong. Please try again.";

// Avoid exporting the entire t-object
// since it's not very descriptive.
// For instance, the use of a t variable
// is common in i18n libraries.
const t = initTRPC.create({
  /**
   * @see https://trpc.io/docs/server/data-transformers
   */
  // transformer: superjson,
  // Errors reach toasts verbatim, so only intentional TRPCError messages are shown;
  // database, provider and validation internals are replaced with short text.
  errorFormatter({ shape, error }) {
    if (error.cause instanceof ZodError) {
      return {
        ...shape,
        message: error.cause.issues[0]?.message ?? "Invalid input.",
      };
    }

    if (error.code === "INTERNAL_SERVER_ERROR") {
      Sentry.captureException(error.cause ?? error);
      return { ...shape, message: GENERIC_ERROR_MESSAGE };
    }

    return shape;
  },
});
 
// Base router and procedure helpers
export const createTRPCRouter = t.router;
export const createCallerFactory = t.createCallerFactory;
export const baseProcedure = t.procedure;
export const protectedProcedure = baseProcedure.use(async ({ ctx, next }) => {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (!session) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "unauthorized",
    });
  }
  return next({ ctx: { ...ctx, auth: session} });
});

export const premiumProcedure = protectedProcedure.use(
  async ({ctx, next}) => {
    const customer = await polarClient.customers.getStateExternal({
      externalId: ctx.auth.user.id,
    });
    if (
      !customer.activeSubscriptions || customer.activeSubscriptions.length === 0) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Active subscription required",
      });
    }
    return next({ ctx: { ...ctx, customer } });
  },
);
