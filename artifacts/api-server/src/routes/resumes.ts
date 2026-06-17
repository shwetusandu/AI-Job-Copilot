import { Router, type IRouter } from "express";
import { eq, and, desc } from "drizzle-orm";
import { db, resumesTable } from "@workspace/db";
import { requireAuth, getUserId } from "../middlewares/requireAuth";
import { CreateResumeBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.post("/resumes", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const parsed = CreateResumeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [resume] = await db
    .insert(resumesTable)
    .values({ ...parsed.data, userId })
    .returning();

  res.status(201).json(resume);
});

router.get("/resumes", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const resumes = await db
    .select()
    .from(resumesTable)
    .where(eq(resumesTable.userId, userId))
    .orderBy(desc(resumesTable.uploadedAt));
  res.json(resumes);
});

router.get("/resumes/:id", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const [resume] = await db
    .select()
    .from(resumesTable)
    .where(and(eq(resumesTable.id, id), eq(resumesTable.userId, userId)));

  if (!resume) {
    res.status(404).json({ error: "Resume not found" });
    return;
  }

  res.json(resume);
});

router.delete("/resumes/:id", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const [deleted] = await db
    .delete(resumesTable)
    .where(and(eq(resumesTable.id, id), eq(resumesTable.userId, userId)))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Resume not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
