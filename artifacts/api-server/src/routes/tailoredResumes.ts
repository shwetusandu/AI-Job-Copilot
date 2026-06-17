import { Router, type IRouter } from "express";
import { eq, and, desc } from "drizzle-orm";
import { db, tailoredResumesTable } from "@workspace/db";
import { requireAuth, getUserId } from "../middlewares/requireAuth";
import {
  CreateTailoredResumeBody,
  GetTailoredResumeParams,
  ListTailoredResumesQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/tailored-resumes", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const query = ListTailoredResumesQueryParams.safeParse(req.query);

  let dbQuery = db
    .select()
    .from(tailoredResumesTable)
    .where(eq(tailoredResumesTable.userId, userId))
    .$dynamic();

  if (query.success && query.data.jobId) {
    dbQuery = dbQuery.where(
      and(
        eq(tailoredResumesTable.userId, userId),
        eq(tailoredResumesTable.jobId, query.data.jobId),
      ),
    );
  }

  const results = await dbQuery.orderBy(desc(tailoredResumesTable.createdAt));
  res.json(results);
});

router.post("/tailored-resumes", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const parsed = CreateTailoredResumeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [result] = await db
    .insert(tailoredResumesTable)
    .values({ ...parsed.data, userId })
    .returning();

  res.status(201).json(result);
});

router.get("/tailored-resumes/:id", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const params = GetTailoredResumeParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [result] = await db
    .select()
    .from(tailoredResumesTable)
    .where(and(eq(tailoredResumesTable.id, params.data.id), eq(tailoredResumesTable.userId, userId)));

  if (!result) {
    res.status(404).json({ error: "Tailored resume not found" });
    return;
  }

  res.json(result);
});

export default router;
