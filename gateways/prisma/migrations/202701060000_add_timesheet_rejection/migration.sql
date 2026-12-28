-- Manager rejection fields on the Timesheet sheet (rejected status already
-- existed in `status`; these stamp who/when/why it was rejected).

ALTER TABLE "Timesheet"
    ADD COLUMN "rejectedAt" TIMESTAMP(3),
    ADD COLUMN "rejectedBy" TEXT,
    ADD COLUMN "rejectionReason" TEXT;
