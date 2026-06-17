import { Router, type IRouter } from "express";
import multer from "multer";
import { db, resumesTable } from "@workspace/db";
import { requireAuth, getUserId } from "../middlewares/requireAuth";
import { openai } from "@workspace/integrations-openai-ai-server";
import { buildResumeParsingPrompt } from "../lib/prompts/resumeParsing";

const router: IRouter = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];
    if (
      allowed.includes(file.mimetype) ||
      file.originalname.toLowerCase().endsWith(".pdf") ||
      file.originalname.toLowerCase().endsWith(".docx")
    ) {
      cb(null, true);
    } else {
      cb(new Error("Only PDF and DOCX files are supported. Legacy .doc files are not accepted."));
    }
  },
});

async function extractTextFromFile(
  buffer: Buffer,
  mimetype: string,
  filename: string,
): Promise<string> {
  const isPdf =
    mimetype === "application/pdf" || filename.toLowerCase().endsWith(".pdf");

  if (isPdf) {
    const pdfParse = (await import("pdf-parse")).default;
    const result = await pdfParse(buffer);
    return result.text;
  } else {
    const mammoth = await import("mammoth");
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  }
}

async function parseResumeWithAI(rawText: string): Promise<string> {
  const prompt = buildResumeParsingPrompt(rawText);
  const response = await openai.chat.completions.create({
    model: "gpt-5.4",
    max_completion_tokens: 8192,
    messages: [{ role: "user", content: prompt }],
  });
  return response.choices[0]?.message?.content ?? "";
}

router.post(
  "/resumes/upload",
  requireAuth,
  upload.single("file"),
  async (req, res): Promise<void> => {
    const userId = getUserId(req);

    if (!req.file) {
      res.status(400).json({ error: "No file uploaded. Please upload a PDF or DOCX file." });
      return;
    }

    const { buffer, mimetype, originalname } = req.file;

    try {
      const rawText = await extractTextFromFile(buffer, mimetype, originalname);

      if (!rawText || rawText.trim().length < 50) {
        res.status(400).json({
          error: "Could not extract text from the file. Please ensure it is not image-only or corrupted.",
        });
        return;
      }

      let parsedSkills: string | null = null;
      try {
        parsedSkills = await parseResumeWithAI(rawText);
      } catch (aiErr) {
        console.error("AI parsing failed, storing raw text only:", aiErr);
      }

      const [resume] = await db
        .insert(resumesTable)
        .values({
          userId,
          filename: originalname,
          rawText: rawText.trim(),
          parsedSkills,
        })
        .returning();

      res.status(201).json(resume);
    } catch (err) {
      console.error("Resume upload error:", err);
      if (err instanceof Error && err.message.includes("Only PDF")) {
        res.status(400).json({ error: err.message });
      } else {
        res.status(500).json({ error: "Failed to process the file. Please try again." });
      }
    }
  },
);

export default router;
