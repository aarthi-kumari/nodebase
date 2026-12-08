import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

const connectionString = process.env.DATABASE_URL
  ? `${process.env.DATABASE_URL}${process.env.DATABASE_URL.includes("?") ? "&" : "?"}uselibpqcompat=true&sslmode=require`
  : undefined;

const createPrismaClient = () =>
  new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });

// After `prisma generate`, hot reload loads a new PrismaClient class; a client
// cached from the old class doesn't know about new models or fields.
const isPrismaClientStale = (client: PrismaClient) =>
  !(client instanceof PrismaClient);

const prisma =
  globalForPrisma.prisma && !isPrismaClientStale(globalForPrisma.prisma)
    ? globalForPrisma.prisma
    : createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export default prisma;
