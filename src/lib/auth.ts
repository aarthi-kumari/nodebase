import { checkout, polar, portal } from "@polar-sh/better-auth"
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import prisma from "@/lib/db";
import { polarClient, POLAR_PRO_PRODUCT_ID } from "./polar";

export const auth = betterAuth({
    database: prismaAdapter(prisma, {
        provider: "postgresql",
    }),
    emailAndPassword: {
        enabled: true,
        autoSignIn: true,
        maxPasswordLength: 128,
    },
    // Stored in Postgres so limits survive restarts and are shared across instances.
    rateLimit: {
        enabled: true,
        storage: "database",
        window: 60,
        max: 100,
        customRules: {
            "/sign-up/email": { window: 60 * 60, max: 5 },
            "/sign-in/email": { window: 60, max: 10 },
        },
    },
    plugins: [
        polar({
            client: polarClient,
            createCustomerOnSignUp: true,
            use: [
                checkout({
                    products: [
                        {
                            productId: POLAR_PRO_PRODUCT_ID,
                            slug: "pro",
                        }
                    ],
                    successUrl: process.env.POLAR_SUCCESS_URL!,
                    authenticatedUsersOnly: true,
                }),
                portal(),
            ]
        })
    ]

});
