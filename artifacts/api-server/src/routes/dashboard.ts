import { Router, type IRouter } from "express";
import { eq, count } from "drizzle-orm";
import { db, applicationsTable, resumesTable, jobsTable } from "@workspace/db";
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
  });
});

export default router;
