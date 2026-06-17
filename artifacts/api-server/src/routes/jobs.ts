import { Router, type IRouter } from "express";
import { eq, and, desc } from "drizzle-orm";
import { db, jobsTable } from "@workspace/db";
import { requireAuth, getUserId } from "../middlewares/requireAuth";
import {
  CreateJobBody,
  UpdateJobBody,
  GetJobParams,
  UpdateJobParams,
  DeleteJobParams,
} from "@workspace/api-zod";
import { openai } from "@workspace/integrations-openai-ai-server";
import { buildJobExtractionPrompt } from "../lib/prompts/jobExtraction";
import dns from "dns/promises";

const router: IRouter = Router();

// Strip HTML tags and collapse whitespace to plain text
function htmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function isPrivateIp(ip: string): boolean {
  // IPv4 private ranges
  const privateRanges = [
    /^127\./,           // loopback
    /^10\./,            // Class A private
    /^192\.168\./,      // Class C private
    /^172\.(1[6-9]|2\d|3[01])\./,  // Class B private
    /^169\.254\./,      // link-local
    /^0\./,             // "this" network
    /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./,  // CGNAT
  ];
  // IPv6 private/loopback
  const privateV6 = [
    /^::1$/,            // loopback
    /^fc/i,             // ULA
    /^fd/i,             // ULA
    /^fe80/i,           // link-local
  ];
  return privateRanges.some((r) => r.test(ip)) || privateV6.some((r) => r.test(ip));
}

router.post("/jobs/extract-url", requireAuth, async (req, res): Promise<void> => {
  const { url } = (req.body ?? {}) as { url?: string };
  if (!url || typeof url !== "string" || !url.startsWith("http")) {
    res.status(400).json({ error: "A valid http(s) URL is required" });
    return;
  }

  // SSRF: validate parsed hostname resolves to a public IP
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url);
  } catch {
    res.status(400).json({ error: "Invalid URL format" });
    return;
  }
  if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
    res.status(400).json({ error: "Only http and https URLs are allowed" });
    return;
  }
  try {
    const addresses = await dns.lookup(parsedUrl.hostname, { all: true });
    for (const { address } of addresses) {
      if (isPrivateIp(address)) {
        res.status(400).json({ error: "URL points to a private or internal address" });
        return;
      }
    }
  } catch {
    res.status(400).json({ error: "Could not resolve hostname" });
    return;
  }

  let pageText: string;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; JobCopilot/1.0; +https://jobcopilot.app)",
        Accept: "text/html,application/xhtml+xml",
      },
    });
    clearTimeout(timeout);
    if (!response.ok) {
      res.status(400).json({ error: `Failed to fetch URL (HTTP ${response.status}). The site may require login.` });
      return;
    }
    const html = await response.text();
    pageText = htmlToText(html).slice(0, 12000); // cap to avoid token overflow
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes("abort") || msg.includes("timeout")) {
      res.status(400).json({ error: "URL fetch timed out. Try a different URL." });
    } else {
      res.status(400).json({ error: "Could not fetch the URL. The site may block automated access." });
    }
    return;
  }

  try {
    const prompt = `You are a job description extractor. Given the raw text of a job posting page, extract the following fields.

Return ONLY a valid JSON object (no markdown, no code fences):
{
  "title": "exact job title",
  "company": "company name",
  "jdText": "full job description text including responsibilities, requirements, and qualifications — as much detail as possible"
}

If you cannot confidently determine a field, use an empty string.

Page text:
${pageText}`;

    const aiResponse = await openai.chat.completions.create({
      model: "gpt-5.4",
      max_completion_tokens: 4096,
      messages: [{ role: "user", content: prompt }],
    });

    const raw = (aiResponse.choices[0]?.message?.content ?? "").trim();
    const cleaned = raw
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```\s*$/i, "")
      .trim();

    const result = JSON.parse(cleaned) as { title: string; company: string; jdText: string };
    if (!result.title && !result.company && !result.jdText) {
      res.status(400).json({ error: "Could not extract job details from this page. Try pasting the description manually." });
      return;
    }

    res.json(result);
  } catch (err) {
    console.error("URL extract AI error:", err);
    res.status(400).json({ error: "AI could not parse job details from this page. Try pasting manually." });
  }
});

router.get("/jobs", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const jobs = await db
    .select()
    .from(jobsTable)
    .where(eq(jobsTable.userId, userId))
    .orderBy(desc(jobsTable.createdAt));
  res.json(jobs);
});

router.post("/jobs", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const parsed = CreateJobBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  let extractedRequirements: string | null = null;
  try {
    const prompt = buildJobExtractionPrompt(parsed.data.jdText);
    const response = await openai.chat.completions.create({
      model: "gpt-5.4",
      max_completion_tokens: 8192,
      messages: [{ role: "user", content: prompt }],
    });
    extractedRequirements = response.choices[0]?.message?.content ?? null;
  } catch (err) {
    console.error("JD extraction AI failed:", err);
  }

  const [job] = await db
    .insert(jobsTable)
    .values({ ...parsed.data, userId, extractedRequirements })
    .returning();

  res.status(201).json(job);
});

router.get("/jobs/:id", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const params = GetJobParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [job] = await db
    .select()
    .from(jobsTable)
    .where(and(eq(jobsTable.id, params.data.id), eq(jobsTable.userId, userId)));

  if (!job) {
    res.status(404).json({ error: "Job not found" });
    return;
  }

  res.json(job);
});

router.patch("/jobs/:id", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const params = UpdateJobParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateJobBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [job] = await db
    .update(jobsTable)
    .set(parsed.data)
    .where(and(eq(jobsTable.id, params.data.id), eq(jobsTable.userId, userId)))
    .returning();

  if (!job) {
    res.status(404).json({ error: "Job not found" });
    return;
  }

  res.json(job);
});

router.delete("/jobs/:id", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const params = DeleteJobParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(jobsTable)
    .where(and(eq(jobsTable.id, params.data.id), eq(jobsTable.userId, userId)))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Job not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
