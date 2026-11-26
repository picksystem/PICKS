-- Leave requests: cancellation audit trail (a cancelled request keeps a
-- distinct 'cancelled' status plus who/when; manager rejections keep
-- 'rejected' untouched)

ALTER TABLE "UserLeaveRequest" ADD COLUMN "cancelledAt" TIMESTAMP(3);
ALTER TABLE "UserLeaveRequest" ADD COLUMN "cancelledBy" TEXT;

-- Timesheet lines: per-day external / internal notes (JSON-string maps of
-- dayKey "monday"…"sunday" → note, mirroring the attachments convention)

ALTER TABLE "TimesheetLine" ADD COLUMN "dayExternalNotes" TEXT;
ALTER TABLE "TimesheetLine" ADD COLUMN "dayInternalNotes" TEXT;

-- Admin controls: timesheet day-hours admin controls

ALTER TABLE "AdminControls" ADD COLUMN "maxHoursPerDay" DOUBLE PRECISION NOT NULL DEFAULT 8;
ALTER TABLE "AdminControls" ADD COLUMN "allowOverMaxHours" BOOLEAN NOT NULL DEFAULT false;

-- Per-user daily-hour overrides ("User specific daily hours"); an absent
-- row means the AdminControls global default applies

CREATE TABLE "UserDailyHours" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "dayKey" TEXT NOT NULL,
    "hours" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserDailyHours_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "UserDailyHours_userId_dayKey_key" ON "UserDailyHours"("userId", "dayKey");
CREATE INDEX "UserDailyHours_userId_idx" ON "UserDailyHours"("userId");
