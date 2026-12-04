-- Add createdBy to User table
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "createdBy" TEXT;
