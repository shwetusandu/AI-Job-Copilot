import { Router, type IRouter } from "express";
import { eq, and, desc } from "drizzle-orm";
import { db, coverLettersTable } from "@workspace/db";
import { requireAuth, getUserId } from "../middlewares/requireAuth";
import {
  CreateCoverLetterBody,
  GetCoverLetterParams,
  ListCoverLettersQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/cover-letters", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const query = ListCoverLettersQueryParams.safeParse(req.query);

  let dbQuery = db
    .select()
    .from(coverLettersTable)
    .where(eq(coverLettersTable.userId, userId))
    .$dynamic();

  if (query.success && query.data.jobId) {
    dbQuery = dbQuery.where(
      and(
        eq(coverLettersTable.userId, userId),
        eq(coverLettersTable.jobId, query.data.jobId),
      ),
    );
  }

  const results = await dbQuery.orderBy(desc(coverLettersTable.createdAt));
  res.json(results);
});

router.post("/cover-letters", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const parsed = CreateCoverLetterBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [result] = await db
    .insert(coverLettersTable)
    .values({ ...parsed.data, userId })
    .returning();

  res.status(201).json(result);
});

router.get("/cover-letters/:id", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const params = GetCoverLetterParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [result] = await db
    .select()
    .from(coverLettersTable)
    .where(and(eq(coverLettersTable.id, params.data.id), eq(coverLettersTable.userId, userId)));

  if (!result) {
    res.status(404).json({ error: "Cover letter not found" });
    return;
  }

  res.json(result);
});

export default router;
