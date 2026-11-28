ALTER TABLE "transcriptions" ADD COLUMN "video_url" text;--> statement-breakpoint
ALTER TABLE "transcriptions" ADD COLUMN "video_id" text;--> statement-breakpoint
-- Backfill: copia os valores legados para as novas colunas
UPDATE "transcriptions" SET "video_url" = "youtube_url", "video_id" = "youtube_id" WHERE "video_url" IS NULL;
