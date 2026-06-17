import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const tailoredResumesTable = pgTable("tailored_resumes", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  jobId: integer("job_id").notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertTailoredResumeSchema = createInsertSchema(tailoredResumesTable).omit({ id: true, createdAt: true });
export type InsertTailoredResume = z.infer<typeof insertTailoredResumeSchema>;
export type TailoredResume = typeof tailoredResumesTable.$inferSelect;
