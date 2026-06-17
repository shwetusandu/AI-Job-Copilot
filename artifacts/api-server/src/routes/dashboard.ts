import { Router, type IRouter } from "express";
import { eq, count, desc } from "drizzle-orm";
import { db, applicationsTable, resumesTable, jobsTable, interviewPrepsTable } from "@workspace/db";
import { requireAuth, getUserId } from "../middlewares/requireAuth";

const router: IRouter = Router();

router.get("/dashboard/stats", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);

  const [resumeCountResult] = await db
    .select({ count: count() })
    .from(resumesTable)
    .where(eq(resumesTable.userId, userId));

  const [jobCountResult] = await db
    .select({ count: count() })
    .from(jobsTable)
    .where(eq(jobsTable.userId, userId));

  const applications = await db
    .select({ status: applicationsTable.status })
    .from(applicationsTable)
    .where(eq(applicationsTable.userId, userId));

  const [recentResume] = await db
    .select()
    .from(resumesTable)
    .where(eq(resumesTable.userId, userId))
    .orderBy(desc(resumesTable.uploadedAt))
    .limit(1);

  const recentJobs = await db
    .select()
    .from(jobsTable)
    .where(eq(jobsTable.userId, userId))
    .orderBy(desc(jobsTable.createdAt))
    .limit(5);

  const recentPrepsRaw = await db
    .select({
      id: interviewPrepsTable.id,
      jobId: interviewPrepsTable.jobId,
      createdAt: interviewPrepsTable.createdAt,
      jobTitle: jobsTable.title,
      jobCompany: jobsTable.company,
    })
    .from(interviewPrepsTable)
    .leftJoin(jobsTable, eq(interviewPrepsTable.jobId, jobsTable.id))
    .where(eq(interviewPrepsTable.userId, userId))
    .orderBy(desc(interviewPrepsTable.createdAt))
    .limit(3);

  const byStatus = {
    saved: 0,
    applied: 0,
    interview: 0,
    offer: 0,
    rejected: 0,
  };

  for (const app of applications) {
    const s = app.status as keyof typeof byStatus;
    if (s in byStatus) {
      byStatus[s]++;
    }
  }

  res.json({
    totalApplications: applications.length,
    byStatus,
    resumeCount: resumeCountResult?.count ?? 0,
    jobCount: jobCountResult?.count ?? 0,
    recentResume: recentResume ?? null,
    recentJobs,
    recentInterviewPreps: recentPrepsRaw.map((p) => ({
      id: p.id,
      jobId: p.jobId,
      jobTitle: p.jobTitle ?? `Job #${p.jobId}`,
      jobCompany: p.jobCompany ?? "",
      createdAt: p.createdAt,
    })),
  });
});

export default router;
