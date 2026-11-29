-- Add vendor, hierarchy, and sourcingModel to User table
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "vendor" TEXT;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "hierarchy" TEXT;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "sourcingModel" TEXT;
