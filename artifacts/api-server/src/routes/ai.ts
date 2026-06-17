import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import {
  db,
  resumesTable,
  jobsTable,
  tailoredResumesTable,
  coverLettersTable,
  interviewPrepsTable,
} from "@workspace/db";
import { requireAuth, getUserId } from "../middlewares/requireAuth";
import { openai } from "@workspace/integrations-openai-ai-server";
import { buildMatchScorePrompt } from "../lib/prompts/matchScore";
import { buildMissingSkillsPrompt } from "../lib/prompts/missingSkills";
import { buildResumeTailoringPrompt } from "../lib/prompts/resumeTailoring";
import { buildCoverLetterPrompt } from "../lib/prompts/coverLetter";
import { buildInterviewPrepPrompt } from "../lib/prompts/interviewPrep";

const router: IRouter = Router();

function parseAgentInput(body: unknown): { resumeId: number; jobId: number } | null {
  if (typeof body !== "object" || body === null) return null;
  const b = body as Record<string, unknown>;
  const resumeId = Number(b.resumeId);
  const jobId = Number(b.jobId);
  if (!Number.isInteger(resumeId) || resumeId <= 0) return null;
  if (!Number.isInteger(jobId) || jobId <= 0) return null;
  return { resumeId, jobId };
}

async function callAI(prompt: string): Promise<string> {
  const response = await openai.chat.completions.create({
    model: "gpt-5.4",
    max_completion_tokens: 8192,
    messages: [{ role: "user", content: prompt }],
  });
  return response.choices[0]?.message?.content ?? "";
}

function parseJsonResponse<T>(text: string): T {
  const cleaned = text
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
  return JSON.parse(cleaned) as T;
}

async function getResumeAndJob(userId: string, resumeId: number, jobId: number) {
  const [resume] = await db
    .select()
    .from(resumesTable)
    .where(and(eq(resumesTable.id, resumeId), eq(resumesTable.userId, userId)));

  const [job] = await db
    .select()
    .from(jobsTable)
    .where(and(eq(jobsTable.id, jobId), eq(jobsTable.userId, userId)));

  return { resume, job };
}

router.post("/ai/match-score", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const input = parseAgentInput(req.body);
  if (!input) {
    res.status(400).json({ error: "resumeId and jobId are required" });
    return;
  }

  const { resume, job } = await getResumeAndJob(userId, input.resumeId, input.jobId);
  if (!resume || !job) {
    res.status(404).json({ error: "Resume or job not found" });
    return;
  }

  try {
    const prompt = buildMatchScorePrompt(resume.rawText, job.jdText);
    const aiText = await callAI(prompt);
    const result = parseJsonResponse<{ score: number; recommendation: string; strengths: string[]; gaps: string[]; summary: string }>(aiText);

    await db
      .update(jobsTable)
      .set({ matchScore: result.score, matchScoreData: JSON.stringify(result) })
      .where(and(eq(jobsTable.id, job.id), eq(jobsTable.userId, userId)));

    res.json(result);
  } catch (err) {
    console.error("match-score AI error:", err);
    res.status(500).json({ error: "AI analysis failed. Please try again." });
  }
});

router.post("/ai/missing-skills", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const input = parseAgentInput(req.body);
  if (!input) {
    res.status(400).json({ error: "resumeId and jobId are required" });
    return;
  }

  const { resume, job } = await getResumeAndJob(userId, input.resumeId, input.jobId);
  if (!resume || !job) {
    res.status(404).json({ error: "Resume or job not found" });
    return;
  }

  try {
    const prompt = buildMissingSkillsPrompt(resume.rawText, job.jdText);
    const aiText = await callAI(prompt);
    const result = parseJsonResponse(aiText);

    await db
      .update(jobsTable)
      .set({ missingSkillsData: JSON.stringify(result) })
      .where(and(eq(jobsTable.id, job.id), eq(jobsTable.userId, userId)));

    res.json(result);
  } catch (err) {
    console.error("missing-skills AI error:", err);
    res.status(500).json({ error: "AI analysis failed. Please try again." });
  }
});

router.post("/ai/tailor-resume", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const input = parseAgentInput(req.body);
  if (!input) {
    res.status(400).json({ error: "resumeId and jobId are required" });
    return;
  }

  const { resume, job } = await getResumeAndJob(userId, input.resumeId, input.jobId);
  if (!resume || !job) {
    res.status(404).json({ error: "Resume or job not found" });
    return;
  }

  try {
    const prompt = buildResumeTailoringPrompt(resume.rawText, job.jdText);
    const aiText = await callAI(prompt);
    const content = aiText.trim();

    const [saved] = await db
      .insert(tailoredResumesTable)
      .values({ userId, jobId: job.id, content })
      .returning();

    res.status(201).json(saved);
  } catch (err) {
    console.error("tailor-resume AI error:", err);
    res.status(500).json({ error: "AI generation failed. Please try again." });
  }
});

router.post("/ai/cover-letter", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const input = parseAgentInput(req.body);
  if (!input) {
    res.status(400).json({ error: "resumeId and jobId are required" });
    return;
  }

  const { resume, job } = await getResumeAndJob(userId, input.resumeId, input.jobId);
  if (!resume || !job) {
    res.status(404).json({ error: "Resume or job not found" });
    return;
  }

  try {
    const prompt = buildCoverLetterPrompt(resume.rawText, job.jdText, job.title, job.company);
    const content = await callAI(prompt);

    const [saved] = await db
      .insert(coverLettersTable)
      .values({ userId, jobId: job.id, content: content.trim() })
      .returning();

    res.status(201).json(saved);
  } catch (err) {
    console.error("cover-letter AI error:", err);
    res.status(500).json({ error: "AI generation failed. Please try again." });
  }
});

router.post("/ai/interview-prep", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  if (typeof req.body !== "object" || req.body === null) {
    res.status(400).json({ error: "jobId is required" });
    return;
  }
  const b = req.body as Record<string, unknown>;
  const jobId = Number(b.jobId);
  const resumeId = b.resumeId != null ? Number(b.resumeId) : null;
  if (!Number.isInteger(jobId) || jobId <= 0) {
    res.status(400).json({ error: "jobId is required" });
    return;
  }
  if (resumeId !== null && (!Number.isInteger(resumeId) || resumeId <= 0)) {
    res.status(400).json({ error: "resumeId must be a positive integer" });
    return;
  }

  const [job] = await db
    .select()
    .from(jobsTable)
    .where(and(eq(jobsTable.id, jobId), eq(jobsTable.userId, userId)));
  if (!job) {
    res.status(404).json({ error: "Job not found" });
    return;
  }

  let resumeText: string | null = null;
  if (resumeId !== null) {
    const [resume] = await db
      .select()
      .from(resumesTable)
      .where(and(eq(resumesTable.id, resumeId), eq(resumesTable.userId, userId)));
    if (!resume) {
      res.status(404).json({ error: "Resume not found" });
      return;
    }
    resumeText = resume.rawText;
  }

  try {
    const prompt = buildInterviewPrepPrompt(resumeText ?? "", job.jdText, job.title, job.company);
    const aiText = await callAI(prompt);
    const content = aiText.trim();

    const [saved] = await db
      .insert(interviewPrepsTable)
      .values({ userId, jobId: job.id, content })
      .returning();

    res.status(201).json(saved);
  } catch (err) {
    console.error("interview-prep AI error:", err);
    res.status(500).json({ error: "AI generation failed. Please try again." });
  }
});

export default router;
