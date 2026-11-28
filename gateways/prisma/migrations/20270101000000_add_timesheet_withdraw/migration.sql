-- ServiceOps-194: add withdraw support for submitted/pending timesheets
-- Adds withdrawReason and withdrawnAt columns to the Timesheet table

ALTER TABLE "Timesheet" ADD COLUMN IF NOT EXISTS "withdrawReason" TEXT;
ALTER TABLE "Timesheet" ADD COLUMN IF NOT EXISTS "withdrawnAt" TIMESTAMP(3);
