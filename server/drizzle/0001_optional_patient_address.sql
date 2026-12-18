ALTER TABLE "patients" ALTER COLUMN "address_line1" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "patients" ALTER COLUMN "city" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "patients" ALTER COLUMN "state" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "patients" ALTER COLUMN "postal_code" DROP NOT NULL;