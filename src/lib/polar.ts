import { Polar } from "@polar-sh/sdk";

const SANDBOX_PRO_PRODUCT_ID = "1e8da351-afa7-4358-9bc2-98cdaaff64d4";

const polarServer = process.env.POLAR_SERVER === "production" ? "production" : "sandbox";

export const POLAR_PRO_PRODUCT_ID =
    process.env.POLAR_PRO_PRODUCT_ID ?? SANDBOX_PRO_PRODUCT_ID;

export const polarClient = new Polar({
    accessToken: process.env.POLAR_ACCESS_TOKEN,
    server: polarServer,
});
