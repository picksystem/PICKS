-- "+ Add Widget" configurations, stored against a dashboard page (or the home
-- dashboard when page_id is null). The full widget config is kept as JSON text.

CREATE TABLE "DashboardWidget" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "config" TEXT NOT NULL,
    "pageId" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DashboardWidget_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "DashboardWidget_pageId_idx" ON "DashboardWidget"("pageId");

ALTER TABLE "DashboardWidget"
    ADD CONSTRAINT "DashboardWidget_pageId_fkey"
    FOREIGN KEY ("pageId")
    REFERENCES "UserDashboard"("id")
    ON DELETE CASCADE
    ON UPDATE CASCADE;
