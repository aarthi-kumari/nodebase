-- CreateEnum
CREATE TYPE "ExecutionTrigger" AS ENUM ('MANUAL', 'WEBHOOK', 'SCHEDULE');

-- AlterTable
ALTER TABLE "workflow" ADD COLUMN "scheduleCron" TEXT,
ADD COLUMN "scheduleTimezone" TEXT,
ADD COLUMN "scheduleEnabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN "nextRunAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "execution" ADD COLUMN "trigger" "ExecutionTrigger" NOT NULL DEFAULT 'MANUAL';

-- Backfill runs that carried a webhook payload
UPDATE "execution" SET "trigger" = 'WEBHOOK' WHERE "input" IS NOT NULL;

-- CreateIndex
CREATE INDEX "workflow_nextRunAt_idx" ON "workflow"("nextRunAt");

-- CreateIndex
CREATE INDEX "execution_userId_startedAt_idx" ON "execution"("userId", "startedAt");
