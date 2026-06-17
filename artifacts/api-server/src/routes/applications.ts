import { Router, type IRouter } from "express";
import { eq, and, desc, sql } from "drizzle-orm";
import { db, applicationsTable, jobsTable } from "@workspace/db";
import { requireAuth, getUserId } from "../middlewares/requireAuth";
import {
  CreateApplicationBody,
  UpdateApplicationBody,
  GetApplicationParams,
  UpdateApplicationParams,
  DeleteApplicationParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/applications", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const applications = await db
    .select({
      id: applicationsTable.id,
      userId: applicationsTable.userId,
      jobId: applicationsTable.jobId,
      status: applicationsTable.status,
      notes: applicationsTable.notes,
      appliedDate: applicationsTable.appliedDate,
      createdAt: applicationsTable.createdAt,
      job: {
        id: jobsTable.id,
        userId: jobsTable.userId,
        title: jobsTable.title,
        company: jobsTable.company,
        jdText: jobsTable.jdText,
        extractedRequirements: jobsTable.extractedRequirements,
        matchScore: jobsTable.matchScore,
        createdAt: jobsTable.createdAt,
      },
    })
    .from(applicationsTable)
    .leftJoin(
      jobsTable,
      and(
        eq(applicationsTable.jobId, jobsTable.id),
        eq(jobsTable.userId, userId),
      ),
    )
    .where(eq(applicationsTable.userId, userId))
    .orderBy(desc(applicationsTable.createdAt));
  res.json(applications);
});

router.post("/applications", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const parsed = CreateApplicationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  // Verify the referenced job belongs to this user
  const [ownedJob] = await db
    .select({ id: jobsTable.id })
    .from(jobsTable)
    .where(and(eq(jobsTable.id, parsed.data.jobId), eq(jobsTable.userId, userId)));

  if (!ownedJob) {
    res.status(404).json({ error: "Job not found" });
    return;
  }

  const [application] = await db
    .insert(applicationsTable)
    .values({ ...parsed.data, userId, status: parsed.data.status ?? "saved" })
    .returning();

  res.status(201).json(application);
});

router.get("/applications/:id", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const params = GetApplicationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [application] = await db
    .select()
    .from(applicationsTable)
    .where(and(eq(applicationsTable.id, params.data.id), eq(applicationsTable.userId, userId)));

  if (!application) {
    res.status(404).json({ error: "Application not found" });
    return;
  }

  res.json(application);
});

router.patch("/applications/:id", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const params = UpdateApplicationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateApplicationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Partial<typeof applicationsTable.$inferInsert> = {};
  if (parsed.data.status !== undefined) updateData.status = parsed.data.status;
  if (parsed.data.notes !== undefined) updateData.notes = parsed.data.notes || null;
  if (parsed.data.appliedDate !== undefined) updateData.appliedDate = parsed.data.appliedDate || null;

  const [application] = await db
    .update(applicationsTable)
    .set(updateData)
    .where(and(eq(applicationsTable.id, params.data.id), eq(applicationsTable.userId, userId)))
    .returning();

  if (!application) {
    res.status(404).json({ error: "Application not found" });
    return;
  }

  res.json(application);
});

router.delete("/applications/:id", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const params = DeleteApplicationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(applicationsTable)
    .where(and(eq(applicationsTable.id, params.data.id), eq(applicationsTable.userId, userId)))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Application not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
