-- ServiceOps-187: apply schema changes that were never migrated to the database
-- (prisma schema-engine can't connect on Windows; run this manually)
--
-- Prisma migration 20261201000000_add_approval_event was marked as applied
-- but had an empty migration.sql. This adds the missing schema changes
-- from ServiceOps-177.

-- Leave requests: cancellation audit trail
ALTER TABLE "UserLeaveRequest" ADD COLUMN IF NOT EXISTS "cancelledAt" TIMESTAMP(3);
ALTER TABLE "UserLeaveRequest" ADD COLUMN IF NOT EXISTS "cancelledBy" TEXT;

-- Timesheet lines: per-day external / internal notes
ALTER TABLE "TimesheetLine" ADD COLUMN IF NOT EXISTS "dayExternalNotes" TEXT;
ALTER TABLE "TimesheetLine" ADD COLUMN IF NOT EXISTS "dayInternalNotes" TEXT;

-- Admin controls: timesheet day-hours admin controls
ALTER TABLE "AdminControls" ADD COLUMN IF NOT EXISTS "maxHoursPerDay" DOUBLE PRECISION NOT NULL DEFAULT 8;
ALTER TABLE "AdminControls" ADD COLUMN IF NOT EXISTS "allowOverMaxHours" BOOLEAN NOT NULL DEFAULT false;

-- Per-user daily-hour overrides
CREATE TABLE IF NOT EXISTS "UserDailyHours" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "dayKey" TEXT NOT NULL,
    "hours" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "UserDailyHours_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "UserDailyHours_userId_dayKey_key" ON "UserDailyHours"("userId", "dayKey");
CREATE INDEX IF NOT EXISTS "UserDailyHours_userId_idx" ON "UserDailyHours"("userId");
