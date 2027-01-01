ALTER TABLE "content_reports" ADD COLUMN "hostel_id" UUID;

ALTER TABLE "content_reports" DROP CONSTRAINT "content_reports_target_check";

ALTER TABLE "content_reports" ADD CONSTRAINT "content_reports_hostel_id_fkey" FOREIGN KEY ("hostel_id") REFERENCES "hostels"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "content_reports" ADD CONSTRAINT "content_reports_target_check" CHECK (("property_listing_id" IS NOT NULL AND "hostel_id" IS NULL AND "contractor_id" IS NULL) OR ("property_listing_id" IS NULL AND "hostel_id" IS NOT NULL AND "contractor_id" IS NULL) OR ("property_listing_id" IS NULL AND "hostel_id" IS NULL AND "contractor_id" IS NOT NULL));

CREATE INDEX "content_reports_hostel_id_idx" ON "content_reports"("hostel_id");
