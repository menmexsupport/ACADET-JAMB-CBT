CREATE TABLE IF NOT EXISTS "founders" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "full_name" text NOT NULL,
  "role_title" text NOT NULL DEFAULT 'Founder',
  "qualifications" text NOT NULL DEFAULT '',
  "bio" text NOT NULL DEFAULT '',
  "photo_url" text,
  "display_order" integer NOT NULL DEFAULT 0,
  "is_active" boolean NOT NULL DEFAULT true,
  "created_by" uuid,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
