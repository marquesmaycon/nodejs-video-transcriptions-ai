-- Backfill de segurança: garante que nenhuma linha fique sem video_* antes de remover as colunas legadas
UPDATE "videos" SET "video_url" = "youtube_url" WHERE "video_url" IS NULL;--> statement-breakpoint
UPDATE "videos" SET "video_id" = "youtube_id" WHERE "video_id" IS NULL;--> statement-breakpoint
ALTER TABLE "videos" ALTER COLUMN "video_url" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "videos" ALTER COLUMN "video_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "videos" DROP COLUMN "youtube_url";--> statement-breakpoint
ALTER TABLE "videos" DROP COLUMN "youtube_id";
