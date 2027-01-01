ALTER TABLE "property_images" ADD COLUMN "source_url" VARCHAR(2048);

ALTER TABLE "hostel_images" ADD COLUMN "source_url" VARCHAR(2048);

ALTER TABLE "contractor_portfolio" ADD COLUMN "source_url" VARCHAR(2048);

CREATE TABLE "receipts" (
    "id" UUID NOT NULL,
    "payment_id" UUID NOT NULL,
    "issued_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "receipts_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "receipts_payment_id_key" ON "receipts"("payment_id");

ALTER TABLE "receipts" ADD CONSTRAINT "receipts_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "rent_payments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "rental_agreements" ADD CONSTRAINT "rental_agreements_rent_positive_check" CHECK ("monthly_rent" > 0 AND "deposit_amount" >= 0 AND "rent_due_day" BETWEEN 1 AND 28);

ALTER TABLE "rent_charges" ADD CONSTRAINT "rent_charges_amount_positive_check" CHECK ("amount_due" > 0 AND "period_end" >= "period_start");

ALTER TABLE "rent_payments" ADD CONSTRAINT "rent_payments_amount_positive_check" CHECK ("amount" > 0);

ALTER TABLE "hostel_rooms" ADD CONSTRAINT "hostel_rooms_values_check" CHECK ("monthly_price" > 0 AND "capacity" BETWEEN 1 AND 100);

ALTER TABLE "property_listings" ADD CONSTRAINT "property_listings_rent_positive_check" CHECK ("monthly_rent" > 0);
