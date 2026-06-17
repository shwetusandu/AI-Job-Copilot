import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const interviewPrepsTable = pgTable("interview_preparations", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  jobId: integer("job_id").notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertInterviewPrepSchema = createInsertSchema(interviewPrepsTable).omit({ id: true, createdAt: true });
export type InsertInterviewPrep = z.infer<typeof insertInterviewPrepSchema>;
export type InterviewPrep = typeof interviewPrepsTable.$inferSelect;
