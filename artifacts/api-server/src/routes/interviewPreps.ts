import { Router, type IRouter } from "express";
import { eq, and, desc } from "drizzle-orm";
import { db, interviewPrepsTable } from "@workspace/db";
import { requireAuth, getUserId } from "../middlewares/requireAuth";
import {
  CreateInterviewPrepBody,
  GetInterviewPrepParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/interview-preps", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const results = await db
    .select()
    .from(interviewPrepsTable)
    .where(eq(interviewPrepsTable.userId, userId))
    .orderBy(desc(interviewPrepsTable.createdAt));
  res.json(results);
});

router.post("/interview-preps", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const parsed = CreateInterviewPrepBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [result] = await db
    .insert(interviewPrepsTable)
    .values({ ...parsed.data, userId })
    .returning();

  res.status(201).json(result);
});

router.get("/interview-preps/:id", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const params = GetInterviewPrepParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [result] = await db
    .select()
    .from(interviewPrepsTable)
    .where(and(eq(interviewPrepsTable.id, params.data.id), eq(interviewPrepsTable.userId, userId)));

  if (!result) {
    res.status(404).json({ error: "Interview prep not found" });
    return;
  }

  res.json(result);
});

export default router;
