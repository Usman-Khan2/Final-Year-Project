CREATE SCHEMA IF NOT EXISTS "public";

CREATE EXTENSION IF NOT EXISTS "citext";

CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'SUSPENDED');

CREATE TYPE "ListingStatus" AS ENUM ('DRAFT', 'ACTIVE', 'PAUSED', 'ARCHIVED');

CREATE TYPE "PropertyType" AS ENUM ('HOUSE', 'APARTMENT', 'PORTION', 'COMMERCIAL', 'ROOM');

CREATE TYPE "EnquiryStatus" AS ENUM ('OPEN', 'RESPONDED', 'CLOSED');

CREATE TYPE "RentChargeStatus" AS ENUM ('DUE', 'PARTIALLY_PAID', 'PAID', 'OVERDUE', 'WAIVED');

CREATE TYPE "PaymentMethod" AS ENUM ('CASH', 'BANK_TRANSFER_RECORDED', 'OTHER_RECORDED');

CREATE TYPE "ProjectStatus" AS ENUM ('PLANNING', 'ACTIVE', 'PAUSED', 'COMPLETED', 'CANCELLED');

CREATE TYPE "MilestoneStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'DELAYED');

CREATE TYPE "ReportStatus" AS ENUM ('OPEN', 'UNDER_REVIEW', 'RESOLVED', 'DISMISSED');

CREATE TABLE "roles" (
    "id" UUID NOT NULL,
    "name" VARCHAR(40) NOT NULL,
    "display_name" VARCHAR(80) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "permissions" (
    "id" UUID NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "description" VARCHAR(240),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "permissions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "role_permissions" (
    "role_id" UUID NOT NULL,
    "permission_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "role_permissions_pkey" PRIMARY KEY ("role_id","permission_id")
);

CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "email" CITEXT NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "role_id" UUID NOT NULL,
    "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "profiles" (
    "user_id" UUID NOT NULL,
    "display_name" VARCHAR(120) NOT NULL,
    "phone" VARCHAR(30),
    "avatar_url" VARCHAR(2048),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "profiles_pkey" PRIMARY KEY ("user_id")
);

CREATE TABLE "sessions" (
    "id" UUID NOT NULL,
    "token_hash" CHAR(64) NOT NULL,
    "user_id" UUID NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "revoked_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "locations" (
    "id" UUID NOT NULL,
    "province" VARCHAR(100),
    "city" VARCHAR(100) NOT NULL,
    "area" VARCHAR(120),
    "address_line" VARCHAR(240),
    "latitude" DECIMAL(9,6),
    "longitude" DECIMAL(9,6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "locations_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "property_listings" (
    "id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "description" TEXT NOT NULL,
    "property_type" "PropertyType" NOT NULL,
    "monthly_rent" DECIMAL(14,2) NOT NULL,
    "currency" CHAR(3) NOT NULL DEFAULT 'PKR',
    "bedrooms" INTEGER,
    "bathrooms" INTEGER,
    "area_square_feet" INTEGER,
    "status" "ListingStatus" NOT NULL DEFAULT 'DRAFT',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "property_listings_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "property_images" (
    "id" UUID NOT NULL,
    "listing_id" UUID NOT NULL,
    "storage_key" VARCHAR(512) NOT NULL,
    "alt_text" VARCHAR(240),
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "property_images_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "amenities" (
    "id" UUID NOT NULL,
    "name" VARCHAR(80) NOT NULL,

    CONSTRAINT "amenities_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "property_amenities" (
    "listing_id" UUID NOT NULL,
    "amenity_id" UUID NOT NULL,

    CONSTRAINT "property_amenities_pkey" PRIMARY KEY ("listing_id","amenity_id")
);

CREATE TABLE "hostels" (
    "id" UUID NOT NULL,
    "manager_id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "description" TEXT NOT NULL,
    "gender_policy" VARCHAR(40),
    "rules" TEXT,
    "status" "ListingStatus" NOT NULL DEFAULT 'DRAFT',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "hostels_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "hostel_images" (
    "id" UUID NOT NULL,
    "hostel_id" UUID NOT NULL,
    "storage_key" VARCHAR(512) NOT NULL,
    "alt_text" VARCHAR(240),
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "hostel_images_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "hostel_rooms" (
    "id" UUID NOT NULL,
    "hostel_id" UUID NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "monthly_price" DECIMAL(14,2) NOT NULL,
    "currency" CHAR(3) NOT NULL DEFAULT 'PKR',
    "capacity" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "hostel_rooms_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "room_amenities" (
    "room_id" UUID NOT NULL,
    "amenity_id" UUID NOT NULL,

    CONSTRAINT "room_amenities_pkey" PRIMARY KEY ("room_id","amenity_id")
);

CREATE TABLE "hostel_beds" (
    "id" UUID NOT NULL,
    "room_id" UUID NOT NULL,
    "bed_label" VARCHAR(40) NOT NULL,
    "is_available" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "hostel_beds_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "enquiries" (
    "id" UUID NOT NULL,
    "sender_id" UUID NOT NULL,
    "recipient_id" UUID NOT NULL,
    "property_listing_id" UUID,
    "hostel_id" UUID,
    "contractor_id" UUID,
    "subject" VARCHAR(160) NOT NULL,
    "message" VARCHAR(4000) NOT NULL,
    "status" "EnquiryStatus" NOT NULL DEFAULT 'OPEN',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "enquiries_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "rental_agreements" (
    "id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "landlord_id" UUID NOT NULL,
    "property_listing_id" UUID,
    "bed_id" UUID,
    "monthly_rent" DECIMAL(14,2) NOT NULL,
    "deposit_amount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "currency" CHAR(3) NOT NULL DEFAULT 'PKR',
    "start_date" DATE NOT NULL,
    "end_date" DATE,
    "rent_due_day" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "rental_agreements_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "rent_charges" (
    "id" UUID NOT NULL,
    "agreement_id" UUID NOT NULL,
    "period_start" DATE NOT NULL,
    "period_end" DATE NOT NULL,
    "amount_due" DECIMAL(14,2) NOT NULL,
    "currency" CHAR(3) NOT NULL DEFAULT 'PKR',
    "due_date" DATE NOT NULL,
    "status" "RentChargeStatus" NOT NULL DEFAULT 'DUE',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rent_charges_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "rent_payments" (
    "id" UUID NOT NULL,
    "charge_id" UUID NOT NULL,
    "recorded_by_id" UUID NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "currency" CHAR(3) NOT NULL DEFAULT 'PKR',
    "method" "PaymentMethod" NOT NULL,
    "received_at" TIMESTAMPTZ(6) NOT NULL,
    "reference" VARCHAR(120),
    "receipt_code" VARCHAR(60) NOT NULL,
    "note" VARCHAR(500),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rent_payments_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "service_categories" (
    "id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,

    CONSTRAINT "service_categories_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "contractor_profiles" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "display_name" VARCHAR(140) NOT NULL,
    "bio" VARCHAR(3000) NOT NULL,
    "years_active" INTEGER,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "contractor_profiles_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "contractor_services" (
    "id" UUID NOT NULL,
    "contractor_id" UUID NOT NULL,
    "category_id" UUID NOT NULL,
    "description" VARCHAR(1500) NOT NULL,
    "minimum_price" DECIMAL(14,2),
    "currency" CHAR(3) NOT NULL DEFAULT 'PKR',

    CONSTRAINT "contractor_services_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "contractor_service_areas" (
    "contractor_id" UUID NOT NULL,
    "location_id" UUID NOT NULL,

    CONSTRAINT "contractor_service_areas_pkey" PRIMARY KEY ("contractor_id","location_id")
);

CREATE TABLE "contractor_portfolio" (
    "id" UUID NOT NULL,
    "contractor_id" UUID NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "description" VARCHAR(1200),
    "storage_key" VARCHAR(512) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "contractor_portfolio_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "construction_projects" (
    "id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "contractor_id" UUID,
    "title" VARCHAR(160) NOT NULL,
    "description" TEXT NOT NULL,
    "location_text" VARCHAR(240) NOT NULL,
    "currency" CHAR(3) NOT NULL DEFAULT 'PKR',
    "budget" DECIMAL(14,2),
    "status" "ProjectStatus" NOT NULL DEFAULT 'PLANNING',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "construction_projects_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "project_milestones" (
    "id" UUID NOT NULL,
    "project_id" UUID NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "description" VARCHAR(1200),
    "due_date" DATE,
    "completed_at" TIMESTAMPTZ(6),
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "status" "MilestoneStatus" NOT NULL DEFAULT 'PENDING',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "project_milestones_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "progress_updates" (
    "id" UUID NOT NULL,
    "project_id" UUID NOT NULL,
    "milestone_id" UUID,
    "author_id" UUID NOT NULL,
    "note" VARCHAR(4000) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "progress_updates_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "progress_media" (
    "id" UUID NOT NULL,
    "update_id" UUID NOT NULL,
    "storage_key" VARCHAR(512) NOT NULL,
    "alt_text" VARCHAR(240),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "progress_media_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "project_expenses" (
    "id" UUID NOT NULL,
    "project_id" UUID NOT NULL,
    "update_id" UUID,
    "description" VARCHAR(240) NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "currency" CHAR(3) NOT NULL DEFAULT 'PKR',
    "spent_at" DATE NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "project_expenses_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "reviews" (
    "id" UUID NOT NULL,
    "author_id" UUID NOT NULL,
    "property_listing_id" UUID,
    "contractor_id" UUID,
    "rating" INTEGER NOT NULL,
    "body" VARCHAR(2000),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "reviews_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "content_reports" (
    "id" UUID NOT NULL,
    "author_id" UUID NOT NULL,
    "reviewer_id" UUID,
    "property_listing_id" UUID,
    "contractor_id" UUID,
    "reason" VARCHAR(1000) NOT NULL,
    "status" "ReportStatus" NOT NULL DEFAULT 'OPEN',
    "resolution_note" VARCHAR(2000),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "content_reports_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "notifications" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "body" VARCHAR(1000) NOT NULL,
    "read_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "roles_name_key" ON "roles"("name");

CREATE UNIQUE INDEX "permissions_name_key" ON "permissions"("name");

CREATE INDEX "role_permissions_permission_id_idx" ON "role_permissions"("permission_id");

CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

CREATE INDEX "users_role_id_status_idx" ON "users"("role_id", "status");

CREATE INDEX "users_created_at_idx" ON "users"("created_at");

CREATE UNIQUE INDEX "sessions_token_hash_key" ON "sessions"("token_hash");

CREATE INDEX "sessions_user_id_expires_at_idx" ON "sessions"("user_id", "expires_at");

CREATE INDEX "sessions_expires_at_idx" ON "sessions"("expires_at");

CREATE INDEX "locations_city_area_idx" ON "locations"("city", "area");

CREATE INDEX "property_listings_status_property_type_monthly_rent_idx" ON "property_listings"("status", "property_type", "monthly_rent");

CREATE INDEX "property_listings_location_id_status_idx" ON "property_listings"("location_id", "status");

CREATE INDEX "property_listings_owner_id_status_idx" ON "property_listings"("owner_id", "status");

CREATE UNIQUE INDEX "property_images_listing_id_display_order_key" ON "property_images"("listing_id", "display_order");

CREATE UNIQUE INDEX "amenities_name_key" ON "amenities"("name");

CREATE INDEX "property_amenities_amenity_id_idx" ON "property_amenities"("amenity_id");

CREATE INDEX "hostels_location_id_status_idx" ON "hostels"("location_id", "status");

CREATE INDEX "hostels_manager_id_status_idx" ON "hostels"("manager_id", "status");

CREATE UNIQUE INDEX "hostel_images_hostel_id_display_order_key" ON "hostel_images"("hostel_id", "display_order");

CREATE INDEX "hostel_rooms_hostel_id_idx" ON "hostel_rooms"("hostel_id");

CREATE UNIQUE INDEX "hostel_rooms_hostel_id_name_key" ON "hostel_rooms"("hostel_id", "name");

CREATE INDEX "room_amenities_amenity_id_idx" ON "room_amenities"("amenity_id");

CREATE INDEX "hostel_beds_room_id_is_available_idx" ON "hostel_beds"("room_id", "is_available");

CREATE UNIQUE INDEX "hostel_beds_room_id_bed_label_key" ON "hostel_beds"("room_id", "bed_label");

CREATE INDEX "enquiries_sender_id_created_at_idx" ON "enquiries"("sender_id", "created_at");

CREATE INDEX "enquiries_recipient_id_status_created_at_idx" ON "enquiries"("recipient_id", "status", "created_at");

CREATE INDEX "enquiries_property_listing_id_idx" ON "enquiries"("property_listing_id");

CREATE INDEX "enquiries_hostel_id_idx" ON "enquiries"("hostel_id");

CREATE INDEX "enquiries_contractor_id_idx" ON "enquiries"("contractor_id");

CREATE INDEX "rental_agreements_tenant_id_start_date_idx" ON "rental_agreements"("tenant_id", "start_date");

CREATE INDEX "rental_agreements_landlord_id_start_date_idx" ON "rental_agreements"("landlord_id", "start_date");

CREATE INDEX "rental_agreements_property_listing_id_idx" ON "rental_agreements"("property_listing_id");

CREATE INDEX "rental_agreements_bed_id_idx" ON "rental_agreements"("bed_id");

CREATE INDEX "rent_charges_status_due_date_idx" ON "rent_charges"("status", "due_date");

CREATE UNIQUE INDEX "rent_charges_agreement_id_period_start_key" ON "rent_charges"("agreement_id", "period_start");

CREATE UNIQUE INDEX "rent_payments_receipt_code_key" ON "rent_payments"("receipt_code");

CREATE INDEX "rent_payments_charge_id_received_at_idx" ON "rent_payments"("charge_id", "received_at");

CREATE INDEX "rent_payments_recorded_by_id_received_at_idx" ON "rent_payments"("recorded_by_id", "received_at");

CREATE UNIQUE INDEX "service_categories_name_key" ON "service_categories"("name");

CREATE UNIQUE INDEX "contractor_profiles_user_id_key" ON "contractor_profiles"("user_id");

CREATE INDEX "contractor_services_category_id_idx" ON "contractor_services"("category_id");

CREATE UNIQUE INDEX "contractor_services_contractor_id_category_id_key" ON "contractor_services"("contractor_id", "category_id");

CREATE INDEX "contractor_service_areas_location_id_idx" ON "contractor_service_areas"("location_id");

CREATE INDEX "contractor_portfolio_contractor_id_created_at_idx" ON "contractor_portfolio"("contractor_id", "created_at");

CREATE INDEX "construction_projects_owner_id_status_idx" ON "construction_projects"("owner_id", "status");

CREATE INDEX "construction_projects_contractor_id_status_idx" ON "construction_projects"("contractor_id", "status");

CREATE INDEX "project_milestones_project_id_status_idx" ON "project_milestones"("project_id", "status");

CREATE UNIQUE INDEX "project_milestones_project_id_display_order_key" ON "project_milestones"("project_id", "display_order");

CREATE INDEX "progress_updates_project_id_created_at_idx" ON "progress_updates"("project_id", "created_at");

CREATE INDEX "progress_updates_milestone_id_idx" ON "progress_updates"("milestone_id");

CREATE INDEX "project_expenses_project_id_spent_at_idx" ON "project_expenses"("project_id", "spent_at");

CREATE INDEX "reviews_property_listing_id_created_at_idx" ON "reviews"("property_listing_id", "created_at");

CREATE INDEX "reviews_contractor_id_created_at_idx" ON "reviews"("contractor_id", "created_at");

CREATE INDEX "content_reports_status_created_at_idx" ON "content_reports"("status", "created_at");

CREATE INDEX "content_reports_author_id_created_at_idx" ON "content_reports"("author_id", "created_at");

CREATE INDEX "notifications_user_id_read_at_created_at_idx" ON "notifications"("user_id", "read_at", "created_at");

ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_permission_id_fkey" FOREIGN KEY ("permission_id") REFERENCES "permissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "users" ADD CONSTRAINT "users_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "profiles" ADD CONSTRAINT "profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "property_listings" ADD CONSTRAINT "property_listings_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "property_listings" ADD CONSTRAINT "property_listings_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "property_images" ADD CONSTRAINT "property_images_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "property_listings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "property_amenities" ADD CONSTRAINT "property_amenities_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "property_listings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "property_amenities" ADD CONSTRAINT "property_amenities_amenity_id_fkey" FOREIGN KEY ("amenity_id") REFERENCES "amenities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "hostels" ADD CONSTRAINT "hostels_manager_id_fkey" FOREIGN KEY ("manager_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "hostels" ADD CONSTRAINT "hostels_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "hostel_images" ADD CONSTRAINT "hostel_images_hostel_id_fkey" FOREIGN KEY ("hostel_id") REFERENCES "hostels"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "hostel_rooms" ADD CONSTRAINT "hostel_rooms_hostel_id_fkey" FOREIGN KEY ("hostel_id") REFERENCES "hostels"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "room_amenities" ADD CONSTRAINT "room_amenities_room_id_fkey" FOREIGN KEY ("room_id") REFERENCES "hostel_rooms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "room_amenities" ADD CONSTRAINT "room_amenities_amenity_id_fkey" FOREIGN KEY ("amenity_id") REFERENCES "amenities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "hostel_beds" ADD CONSTRAINT "hostel_beds_room_id_fkey" FOREIGN KEY ("room_id") REFERENCES "hostel_rooms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "enquiries" ADD CONSTRAINT "enquiries_sender_id_fkey" FOREIGN KEY ("sender_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "enquiries" ADD CONSTRAINT "enquiries_recipient_id_fkey" FOREIGN KEY ("recipient_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "enquiries" ADD CONSTRAINT "enquiries_property_listing_id_fkey" FOREIGN KEY ("property_listing_id") REFERENCES "property_listings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "enquiries" ADD CONSTRAINT "enquiries_hostel_id_fkey" FOREIGN KEY ("hostel_id") REFERENCES "hostels"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "enquiries" ADD CONSTRAINT "enquiries_contractor_id_fkey" FOREIGN KEY ("contractor_id") REFERENCES "contractor_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "rental_agreements" ADD CONSTRAINT "rental_agreements_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "rental_agreements" ADD CONSTRAINT "rental_agreements_landlord_id_fkey" FOREIGN KEY ("landlord_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "rental_agreements" ADD CONSTRAINT "rental_agreements_property_listing_id_fkey" FOREIGN KEY ("property_listing_id") REFERENCES "property_listings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "rental_agreements" ADD CONSTRAINT "rental_agreements_bed_id_fkey" FOREIGN KEY ("bed_id") REFERENCES "hostel_beds"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "rent_charges" ADD CONSTRAINT "rent_charges_agreement_id_fkey" FOREIGN KEY ("agreement_id") REFERENCES "rental_agreements"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "rent_payments" ADD CONSTRAINT "rent_payments_charge_id_fkey" FOREIGN KEY ("charge_id") REFERENCES "rent_charges"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "rent_payments" ADD CONSTRAINT "rent_payments_recorded_by_id_fkey" FOREIGN KEY ("recorded_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "contractor_profiles" ADD CONSTRAINT "contractor_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "contractor_services" ADD CONSTRAINT "contractor_services_contractor_id_fkey" FOREIGN KEY ("contractor_id") REFERENCES "contractor_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "contractor_services" ADD CONSTRAINT "contractor_services_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "service_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "contractor_service_areas" ADD CONSTRAINT "contractor_service_areas_contractor_id_fkey" FOREIGN KEY ("contractor_id") REFERENCES "contractor_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "contractor_service_areas" ADD CONSTRAINT "contractor_service_areas_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "contractor_portfolio" ADD CONSTRAINT "contractor_portfolio_contractor_id_fkey" FOREIGN KEY ("contractor_id") REFERENCES "contractor_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "construction_projects" ADD CONSTRAINT "construction_projects_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "construction_projects" ADD CONSTRAINT "construction_projects_contractor_id_fkey" FOREIGN KEY ("contractor_id") REFERENCES "contractor_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "project_milestones" ADD CONSTRAINT "project_milestones_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "construction_projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "progress_updates" ADD CONSTRAINT "progress_updates_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "construction_projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "progress_updates" ADD CONSTRAINT "progress_updates_milestone_id_fkey" FOREIGN KEY ("milestone_id") REFERENCES "project_milestones"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "progress_updates" ADD CONSTRAINT "progress_updates_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "progress_media" ADD CONSTRAINT "progress_media_update_id_fkey" FOREIGN KEY ("update_id") REFERENCES "progress_updates"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "project_expenses" ADD CONSTRAINT "project_expenses_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "construction_projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "project_expenses" ADD CONSTRAINT "project_expenses_update_id_fkey" FOREIGN KEY ("update_id") REFERENCES "progress_updates"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "reviews" ADD CONSTRAINT "reviews_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "reviews" ADD CONSTRAINT "reviews_property_listing_id_fkey" FOREIGN KEY ("property_listing_id") REFERENCES "property_listings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "reviews" ADD CONSTRAINT "reviews_contractor_id_fkey" FOREIGN KEY ("contractor_id") REFERENCES "contractor_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "content_reports" ADD CONSTRAINT "content_reports_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "content_reports" ADD CONSTRAINT "content_reports_reviewer_id_fkey" FOREIGN KEY ("reviewer_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "content_reports" ADD CONSTRAINT "content_reports_property_listing_id_fkey" FOREIGN KEY ("property_listing_id") REFERENCES "property_listings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "content_reports" ADD CONSTRAINT "content_reports_contractor_id_fkey" FOREIGN KEY ("contractor_id") REFERENCES "contractor_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "locations" ADD CONSTRAINT "locations_coordinates_range_check" CHECK (("latitude" IS NULL OR "latitude" BETWEEN -90 AND 90) AND ("longitude" IS NULL OR "longitude" BETWEEN -180 AND 180));
ALTER TABLE "property_listings" ADD CONSTRAINT "property_listings_rent_nonnegative_check" CHECK ("monthly_rent" >= 0);
ALTER TABLE "property_listings" ADD CONSTRAINT "property_listings_counts_nonnegative_check" CHECK (("bedrooms" IS NULL OR "bedrooms" >= 0) AND ("bathrooms" IS NULL OR "bathrooms" >= 0) AND ("area_square_feet" IS NULL OR "area_square_feet" >= 0));
ALTER TABLE "hostel_rooms" ADD CONSTRAINT "hostel_rooms_capacity_positive_check" CHECK ("capacity" > 0 AND "monthly_price" >= 0);
ALTER TABLE "rental_agreements" ADD CONSTRAINT "rental_agreements_target_check" CHECK (("property_listing_id" IS NOT NULL AND "bed_id" IS NULL) OR ("property_listing_id" IS NULL AND "bed_id" IS NOT NULL));
ALTER TABLE "rental_agreements" ADD CONSTRAINT "rental_agreements_values_check" CHECK ("monthly_rent" >= 0 AND "deposit_amount" >= 0 AND "rent_due_day" BETWEEN 1 AND 31 AND ("end_date" IS NULL OR "end_date" >= "start_date"));
ALTER TABLE "rent_charges" ADD CONSTRAINT "rent_charges_amount_period_check" CHECK ("amount_due" >= 0 AND "period_end" >= "period_start");
ALTER TABLE "rent_payments" ADD CONSTRAINT "rent_payments_positive_amount_check" CHECK ("amount" > 0);
ALTER TABLE "contractor_profiles" ADD CONSTRAINT "contractor_profiles_years_active_check" CHECK ("years_active" IS NULL OR "years_active" >= 0);
ALTER TABLE "contractor_services" ADD CONSTRAINT "contractor_services_price_nonnegative_check" CHECK ("minimum_price" IS NULL OR "minimum_price" >= 0);
ALTER TABLE "construction_projects" ADD CONSTRAINT "construction_projects_budget_nonnegative_check" CHECK ("budget" IS NULL OR "budget" >= 0);
ALTER TABLE "project_expenses" ADD CONSTRAINT "project_expenses_amount_nonnegative_check" CHECK ("amount" >= 0);
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_target_check" CHECK (("property_listing_id" IS NOT NULL AND "contractor_id" IS NULL) OR ("property_listing_id" IS NULL AND "contractor_id" IS NOT NULL));
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_rating_range_check" CHECK ("rating" BETWEEN 1 AND 5);
ALTER TABLE "content_reports" ADD CONSTRAINT "content_reports_target_check" CHECK (("property_listing_id" IS NOT NULL AND "contractor_id" IS NULL) OR ("property_listing_id" IS NULL AND "contractor_id" IS NOT NULL));
ALTER TABLE "enquiries" ADD CONSTRAINT "enquiries_single_target_check" CHECK (num_nonnulls("property_listing_id", "hostel_id", "contractor_id") = 1);

ALTER TABLE "locations" ADD CONSTRAINT "locations_coordinates_range_check" CHECK (("latitude" IS NULL OR "latitude" BETWEEN -90 AND 90) AND ("longitude" IS NULL OR "longitude" BETWEEN -180 AND 180));
ALTER TABLE "property_listings" ADD CONSTRAINT "property_listings_rent_nonnegative_check" CHECK ("monthly_rent" >= 0);
ALTER TABLE "property_listings" ADD CONSTRAINT "property_listings_counts_nonnegative_check" CHECK (("bedrooms" IS NULL OR "bedrooms" >= 0) AND ("bathrooms" IS NULL OR "bathrooms" >= 0) AND ("area_square_feet" IS NULL OR "area_square_feet" >= 0));
ALTER TABLE "hostel_rooms" ADD CONSTRAINT "hostel_rooms_capacity_positive_check" CHECK ("capacity" > 0 AND "monthly_price" >= 0);
ALTER TABLE "rental_agreements" ADD CONSTRAINT "rental_agreements_target_check" CHECK (("property_listing_id" IS NOT NULL AND "bed_id" IS NULL) OR ("property_listing_id" IS NULL AND "bed_id" IS NOT NULL));
ALTER TABLE "rental_agreements" ADD CONSTRAINT "rental_agreements_values_check" CHECK ("monthly_rent" >= 0 AND "deposit_amount" >= 0 AND "rent_due_day" BETWEEN 1 AND 31 AND ("end_date" IS NULL OR "end_date" >= "start_date"));
ALTER TABLE "rent_charges" ADD CONSTRAINT "rent_charges_amount_period_check" CHECK ("amount_due" >= 0 AND "period_end" >= "period_start");
ALTER TABLE "rent_payments" ADD CONSTRAINT "rent_payments_positive_amount_check" CHECK ("amount" > 0);
ALTER TABLE "contractor_profiles" ADD CONSTRAINT "contractor_profiles_years_active_check" CHECK ("years_active" IS NULL OR "years_active" >= 0);
ALTER TABLE "contractor_services" ADD CONSTRAINT "contractor_services_price_nonnegative_check" CHECK ("minimum_price" IS NULL OR "minimum_price" >= 0);
ALTER TABLE "construction_projects" ADD CONSTRAINT "construction_projects_budget_nonnegative_check" CHECK ("budget" IS NULL OR "budget" >= 0);
ALTER TABLE "project_expenses" ADD CONSTRAINT "project_expenses_amount_nonnegative_check" CHECK ("amount" >= 0);
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_target_check" CHECK (("property_listing_id" IS NOT NULL AND "contractor_id" IS NULL) OR ("property_listing_id" IS NULL AND "contractor_id" IS NOT NULL));
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_rating_range_check" CHECK ("rating" BETWEEN 1 AND 5);
ALTER TABLE "content_reports" ADD CONSTRAINT "content_reports_target_check" CHECK (("property_listing_id" IS NOT NULL AND "contractor_id" IS NULL) OR ("property_listing_id" IS NULL AND "contractor_id" IS NOT NULL));
ALTER TABLE "enquiries" ADD CONSTRAINT "enquiries_single_target_check" CHECK (num_nonnulls("property_listing_id", "hostel_id", "contractor_id") = 1);
