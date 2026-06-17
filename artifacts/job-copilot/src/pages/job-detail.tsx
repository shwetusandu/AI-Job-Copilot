import { useState, useEffect, useRef } from "react";
import { useParams, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetJob,
  useListTailoredResumes,
  useListCoverLetters,
  useListResumes,
  useListApplications,
  useCreateApplication,
  useCreateResume,
  useGetMatchScore,
  useGetMissingSkills,
  useTailorResume,
  useGenerateCoverLetter,
  getGetJobQueryKey,
  getListTailoredResumesQueryKey,
  getListCoverLettersQueryKey,
  getListResumesQueryKey,
  getListApplicationsQueryKey,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import {
  Building2,
  ChevronLeft,
  FileText,
  Mail,
  Target,
  Sparkles,
  AlertCircle,
  Loader2,
  Copy,
  CheckCheck,
  ChevronDown,
  ChevronUp,
  Zap,
  Send,
  Plus,
  RefreshCw,
  Download,
  ListOrdered,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { Document, Packer, Paragraph, TextRun, BorderStyle } from "docx";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

/* ─── Types ─── */
type TailoredResumeData = {
  professionalSummary?: string;
  skillsSection?: string[];
  experienceEnhancements?: { originalRole: string; enhancedBullets: string[] }[];
  additionalTips?: string[];
};

type ParsedResumeSkills = {
  summary?: string;
  skills?: string[];
  experience?: { company?: string; role?: string; duration?: string; highlights?: string[] }[];
  education?: { institution?: string; degree?: string; year?: string }[];
  certifications?: string[];
};

/* ─── Word doc generator ─── */
async function generateWordDoc(
  parsed: TailoredResumeData,
  originalParsed: ParsedResumeSkills | null,
  jobTitle: string,
  company: string,
): Promise<Blob> {
  const orange = "EA580C";
  const gray = "94A3B8";
  const dark = "1E293B";

  const children: Paragraph[] = [];

  children.push(
    new Paragraph({
      children: [new TextRun({ text: `Tailored Resume — ${jobTitle} at ${company}`, bold: true, size: 36, color: dark })],
      spacing: { after: 400 },
    }),
  );

  if (parsed.professionalSummary) {
    children.push(
      new Paragraph({
        children: [new TextRun({ text: "PROFESSIONAL SUMMARY", bold: true, size: 22, color: dark })],
        spacing: { before: 200, after: 120 },
        border: { bottom: { color: "E2E8F0", size: 6, style: BorderStyle.SINGLE } },
      }),
    );
    if (originalParsed?.summary && originalParsed.summary !== parsed.professionalSummary) {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: originalParsed.summary, color: gray, strike: true, size: 20 })],
          spacing: { after: 80 },
        }),
      );
    }
    children.push(
      new Paragraph({
        children: [new TextRun({ text: parsed.professionalSummary, color: orange, size: 20 })],
        spacing: { after: 280 },
      }),
    );
  }

  if (parsed.skillsSection?.length) {
    children.push(
      new Paragraph({
        children: [new TextRun({ text: "SKILLS", bold: true, size: 22, color: dark })],
        spacing: { before: 200, after: 120 },
        border: { bottom: { color: "E2E8F0", size: 6, style: BorderStyle.SINGLE } },
      }),
    );
    const runs: TextRun[] = [];
    parsed.skillsSection.forEach((skill, i) => {
      const isNew = !originalParsed?.skills?.map((s) => s.toLowerCase()).includes(skill.toLowerCase());
      runs.push(new TextRun({ text: skill, color: isNew ? orange : dark, size: 20 }));
      if (i < parsed.skillsSection!.length - 1) runs.push(new TextRun({ text: " | ", color: gray, size: 20 }));
    });
    children.push(new Paragraph({ children: runs, spacing: { after: 280 } }));
  }

  if (parsed.experienceEnhancements?.length) {
    children.push(
      new Paragraph({
        children: [new TextRun({ text: "EXPERIENCE", bold: true, size: 22, color: dark })],
        spacing: { before: 200, after: 120 },
        border: { bottom: { color: "E2E8F0", size: 6, style: BorderStyle.SINGLE } },
      }),
    );
    for (const exp of parsed.experienceEnhancements) {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: exp.originalRole, bold: true, size: 22 })],
          spacing: { before: 200, after: 80 },
        }),
      );
      const origExp = originalParsed?.experience?.find(
        (e) =>
          (e.role && exp.originalRole.toLowerCase().includes(e.role.toLowerCase().split(" ")[0])) ||
          (e.company && exp.originalRole.toLowerCase().includes(e.company.toLowerCase())),
      );
      for (const b of origExp?.highlights ?? []) {
        children.push(
          new Paragraph({
            children: [new TextRun({ text: `• ${b}`, color: gray, strike: true, size: 18 })],
            indent: { left: 400 },
            spacing: { after: 40 },
          }),
        );
      }
      for (const b of exp.enhancedBullets) {
        children.push(
          new Paragraph({
            children: [new TextRun({ text: `• ${b}`, color: orange, size: 20 })],
            indent: { left: 400 },
            spacing: { after: 80 },
          }),
        );
      }
    }
  }

  if (originalParsed?.education?.length) {
    children.push(
      new Paragraph({
        children: [new TextRun({ text: "EDUCATION", bold: true, size: 22, color: dark })],
        spacing: { before: 280, after: 120 },
        border: { bottom: { color: "E2E8F0", size: 6, style: BorderStyle.SINGLE } },
      }),
    );
    for (const edu of originalParsed.education) {
      children.push(
        new Paragraph({
          children: [
            new TextRun({ text: edu.degree ?? "", bold: true, size: 20 }),
            ...(edu.institution ? [new TextRun({ text: ` · ${edu.institution}`, size: 20, color: gray })] : []),
            ...(edu.year ? [new TextRun({ text: ` (${edu.year})`, size: 20, color: gray })] : []),
          ],
          spacing: { after: 80 },
        }),
      );
    }
  }

  const doc = new Document({ sections: [{ properties: {}, children }] });
  return await Packer.toBlob(doc);
}

/* ─── Resume text formatter (for rawText storage) ─── */
function formatResumeAsText(parsed: TailoredResumeData, jobTitle: string, company: string): string {
  const lines: string[] = [];
  lines.push(`TAILORED RESUME — ${jobTitle} at ${company}`);
  lines.push("=".repeat(60));
  lines.push("");
  if (parsed.professionalSummary) {
    lines.push("PROFESSIONAL SUMMARY");
    lines.push("-".repeat(40));
    lines.push(parsed.professionalSummary);
    lines.push("");
  }
  if (parsed.skillsSection?.length) {
    lines.push("SKILLS");
    lines.push("-".repeat(40));
    lines.push(parsed.skillsSection.join(" | "));
    lines.push("");
  }
  if (parsed.experienceEnhancements?.length) {
    lines.push("EXPERIENCE (ENHANCED)");
    lines.push("-".repeat(40));
    for (const exp of parsed.experienceEnhancements) {
      lines.push(exp.originalRole);
      for (const b of exp.enhancedBullets) lines.push(`• ${b}`);
      lines.push("");
    }
  }
  return lines.join("\n");
}

/* ─── Tailored Resume Viewer (diff) ─── */
function TailoredResumeViewer({
  content,
  originalParsed,
}: {
  content: string;
  originalParsed: ParsedResumeSkills | null;
}) {
  let parsed: TailoredResumeData | null = null;
  try {
    parsed = JSON.parse(content) as TailoredResumeData;
  } catch { /* raw */ }

  if (!parsed) {
    return <div className="text-xs text-foreground whitespace-pre-wrap leading-relaxed">{content}</div>;
  }

  return (
    <div className="space-y-5 text-xs">
      {/* Professional Summary */}
      {parsed.professionalSummary && (
        <div>
          <p className="font-bold text-[10px] uppercase tracking-widest text-primary mb-2 pb-1 border-b border-primary/25">
            Professional Summary
          </p>
          {originalParsed?.summary && (
            <p className="text-muted-foreground line-through mb-1.5 leading-relaxed">{originalParsed.summary}</p>
          )}
          <p className="text-orange-600 font-medium leading-relaxed">{parsed.professionalSummary}</p>
        </div>
      )}

      {/* Skills */}
      {parsed.skillsSection && parsed.skillsSection.length > 0 && (
        <div>
          <p className="font-bold text-[10px] uppercase tracking-widest text-primary mb-2 pb-1 border-b border-primary/25">
            Highlighted Skills
          </p>
          <div className="flex flex-wrap gap-1.5">
            {/* Removed skills (in original but not tailored) */}
            {originalParsed?.skills
              ?.filter((s) => !parsed.skillsSection?.map((ts) => ts.toLowerCase()).includes(s.toLowerCase()))
              .map((skill, i) => (
                <span key={`rm-${i}`} className="px-2 py-0.5 rounded-full bg-muted text-muted-foreground line-through font-medium">
                  {skill}
                </span>
              ))}
            {/* Tailored skills: orange if new, default if kept */}
            {parsed.skillsSection.map((skill, i) => {
              const kept = originalParsed?.skills?.map((s) => s.toLowerCase()).includes(skill.toLowerCase());
              return (
                <span
                  key={i}
                  className={`px-2 py-0.5 rounded-full font-medium ${kept ? "bg-primary/10 text-primary" : "bg-orange-100 text-orange-600 border border-orange-200"}`}
                >
                  {skill}
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Experience */}
      {parsed.experienceEnhancements && parsed.experienceEnhancements.length > 0 && (
        <div>
          <p className="font-bold text-[10px] uppercase tracking-widest text-primary mb-2 pb-1 border-b border-primary/25">
            Enhanced Experience Bullets
          </p>
          <div className="space-y-4">
            {parsed.experienceEnhancements.map((exp, i) => {
              const origExp = originalParsed?.experience?.find(
                (e) =>
                  (e.role && exp.originalRole.toLowerCase().includes(e.role.toLowerCase().split(" ")[0])) ||
                  (e.company && exp.originalRole.toLowerCase().includes(e.company.toLowerCase())),
              );
              return (
                <div key={i}>
                  <p className="font-semibold text-foreground mb-1.5">{exp.originalRole}</p>
                  {/* Original bullets with strikethrough */}
                  {origExp?.highlights?.map((bullet, j) => (
                    <div key={`orig-${j}`} className="flex gap-2 text-muted-foreground line-through mb-0.5 leading-relaxed">
                      <span className="flex-shrink-0 mt-0.5">•</span>
                      <span>{bullet}</span>
                    </div>
                  ))}
                  {/* Enhanced bullets in orange */}
                  <ul className="space-y-1.5 mt-1.5">
                    {exp.enhancedBullets.map((bullet, j) => (
                      <li key={j} className="flex gap-2 leading-relaxed">
                        <span className="flex-shrink-0 mt-0.5 text-orange-500">•</span>
                        <span className="text-orange-600">{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Education (unchanged from original) */}
      {originalParsed?.education && originalParsed.education.length > 0 && (
        <div>
          <p className="font-bold text-[10px] uppercase tracking-widest text-primary mb-2 pb-1 border-b border-primary/25">
            Education <span className="text-muted-foreground font-normal normal-case tracking-normal">(unchanged)</span>
          </p>
          {originalParsed.education.map((edu, i) => (
            <div key={i} className="text-foreground">
              <span className="font-medium">{edu.degree}</span>
              {edu.institution && <span className="text-muted-foreground"> · {edu.institution}</span>}
              {edu.year && <span className="text-muted-foreground"> ({edu.year})</span>}
            </div>
          ))}
        </div>
      )}

      {/* Legend */}
      <div className="flex flex-wrap gap-4 pt-1 border-t border-border mt-2">
        <span className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
          <span className="px-1.5 py-0.5 rounded bg-orange-100 text-orange-600 border border-orange-200 font-medium text-[10px]">skill</span>
          New / updated by AI
        </span>
        <span className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
          <span className="px-1.5 py-0.5 rounded bg-muted text-muted-foreground line-through font-medium text-[10px]">skill</span>
          Removed
        </span>
        <span className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
          <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary font-medium text-[10px]">skill</span>
          Kept from original
        </span>
      </div>
    </div>
  );
}

/* ─── Small helpers ─── */
function ScoreRing({ score }: { score: number }) {
  const color = score >= 80 ? "text-green-600" : score >= 50 ? "text-amber-500" : "text-red-500";
  const bg = score >= 80 ? "bg-green-100" : score >= 50 ? "bg-amber-50" : "bg-red-50";
  const rec = score >= 80 ? "Apply" : score >= 50 ? "Consider" : "Skip";
  const recColor = score >= 80 ? "bg-green-100 text-green-700" : score >= 50 ? "bg-amber-100 text-amber-700" : "bg-red-100 text-red-600";
  return (
    <div className={`flex items-center gap-4 p-4 rounded-lg ${bg}`}>
      <div className="relative w-16 h-16 flex-shrink-0">
        <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
          <circle cx="18" cy="18" r="15.9" fill="none" stroke="currentColor" strokeWidth="3" className="text-muted-foreground/20" />
          <circle cx="18" cy="18" r="15.9" fill="none" strokeWidth="3" strokeDasharray={`${score} ${100 - score}`} strokeLinecap="round" className={color.replace("text-", "stroke-")} />
        </svg>
        <span className={`absolute inset-0 flex items-center justify-center text-sm font-bold ${color}`}>{score}</span>
      </div>
      <div>
        <Badge className={`${recColor} border-0 font-semibold mb-1`}>{rec}</Badge>
        <div className="h-2 w-32 rounded-full bg-muted overflow-hidden">
          <div className={`h-full rounded-full transition-all ${score >= 80 ? "bg-green-500" : score >= 50 ? "bg-amber-400" : "bg-red-400"}`} style={{ width: `${score}%` }} />
        </div>
      </div>
    </div>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); };
  return (
    <Button variant="outline" size="sm" className="gap-1.5 text-xs" onClick={copy}>
      {copied ? <><CheckCheck className="w-3.5 h-3.5 text-green-500" /> Copied</> : <><Copy className="w-3.5 h-3.5" /> Copy</>}
    </Button>
  );
}

function ResumeSelector({ resumes, value, onChange }: { resumes: { id: number; filename: string }[]; value: string; onChange: (v: string) => void }) {
  if (resumes.length === 0) return <p className="text-xs text-muted-foreground">Upload a resume first to use AI features.</p>;
  return (
    <div className="flex items-center gap-2">
      <Label className="text-xs whitespace-nowrap">Resume:</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="h-7 text-xs w-48"><SelectValue placeholder="Select resume..." /></SelectTrigger>
        <SelectContent>
          {resumes.map((r) => <SelectItem key={r.id} value={String(r.id)} className="text-xs">{r.filename}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  );
}

/* ─── Right sidebar nav ─── */
const PAGE_SECTIONS = [
  { label: "Resume Match Score", anchor: "match-score", icon: Target },
  { label: "Gap Analysis", anchor: "gap-analysis", icon: AlertCircle },
  { label: "Extracted Requirements", anchor: "extracted-requirements", icon: ListOrdered },
  { label: "Tailored Resume", anchor: "tailored-resume", icon: FileText },
  { label: "Cover Letter", anchor: "cover-letter", icon: Mail },
  { label: "Full Job Description", anchor: "full-jd", icon: FileText },
];

function PageNav({ activeSection }: { activeSection: string }) {
  return (
    <div className="sticky top-4 space-y-0.5">
      <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground px-2 mb-2">On this page</p>
      {PAGE_SECTIONS.map(({ label, anchor, icon: Icon }) => (
        <a
          key={anchor}
          href={`#${anchor}`}
          className={`flex items-center gap-2 text-xs py-1.5 px-2 rounded-md transition-colors ${
            activeSection === anchor ? "bg-primary/10 text-primary font-medium" : "text-muted-foreground hover:text-foreground hover:bg-muted"
          }`}
        >
          <Icon className="w-3 h-3 flex-shrink-0" />
          <span className="leading-tight">{label}</span>
        </a>
      ))}
    </div>
  );
}

/* ─── Main Page ─── */
export default function JobDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const jobId = parseInt(id ?? "0", 10);

  const [selectedResumeId, setSelectedResumeId] = useState<string>("");
  const [matchResult, setMatchResult] = useState<{ score: number; recommendation: string; strengths: string[]; gaps: string[]; summary: string } | null>(null);
  const [missingSkillsResult, setMissingSkillsResult] = useState<{ missingSkills: { skill: string; importance: string; suggestion: string }[]; missingKeywords: string[]; improvements: string[] } | null>(null);
  const [expandedTailored, setExpandedTailored] = useState<number | null>(null);
  const [expandedCover, setExpandedCover] = useState<number | null>(null);
  const [acceptedResumeIds, setAcceptedResumeIds] = useState<Set<number>>(new Set());
  const [acceptingId, setAcceptingId] = useState<number | null>(null);
  const [activeSection, setActiveSection] = useState("match-score");
  const sectionRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    const observers: IntersectionObserver[] = [];
    PAGE_SECTIONS.forEach(({ anchor }) => {
      const el = sectionRefs.current[anchor];
      if (!el) return;
      const obs = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) setActiveSection(anchor); }, { threshold: 0.3 });
      obs.observe(el);
      observers.push(obs);
    });
    return () => observers.forEach((o) => o.disconnect());
  }, []);

  const { data: job, isLoading } = useGetJob(jobId, { query: { enabled: !!jobId, queryKey: getGetJobQueryKey(jobId) } });
  const { data: applications } = useListApplications({ query: { queryKey: getListApplicationsQueryKey() } });
  const createApplication = useCreateApplication();
  const createResume = useCreateResume();
  const existingApplication = applications?.find((a) => a.jobId === jobId);

  useEffect(() => {
    if (!job) return;
    if (job.matchScoreData && matchResult === null) {
      try { setMatchResult(JSON.parse(job.matchScoreData) as typeof matchResult); } catch { /* ignore */ }
    }
    if (job.missingSkillsData && missingSkillsResult === null) {
      try { setMissingSkillsResult(JSON.parse(job.missingSkillsData) as typeof missingSkillsResult); } catch { /* ignore */ }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job]);

  const { data: tailoredResumes, isLoading: loadingTailored } = useListTailoredResumes({ jobId }, { query: { enabled: !!jobId, queryKey: getListTailoredResumesQueryKey({ jobId }) } });
  const { data: coverLetters, isLoading: loadingCover } = useListCoverLetters({ jobId }, { query: { enabled: !!jobId, queryKey: getListCoverLettersQueryKey({ jobId }) } });
  const { data: resumes } = useListResumes({ query: { queryKey: getListResumesQueryKey() } });

  const getMatchScore = useGetMatchScore();
  const getMissingSkills = useGetMissingSkills();
  const tailorResume = useTailorResume();
  const generateCoverLetter = useGenerateCoverLetter();

  const resumeId = selectedResumeId ? parseInt(selectedResumeId, 10) : null;

  /* Get the original parsed resume for diff */
  const getOriginalParsed = (): ParsedResumeSkills | null => {
    if (!selectedResumeId || !resumes) return null;
    const r = resumes.find((x) => String(x.id) === selectedResumeId);
    if (!r?.parsedSkills) return null;
    try { return JSON.parse(r.parsedSkills) as ParsedResumeSkills; } catch { return null; }
  };

  /* Handlers */
  const handleMatchScore = () => {
    if (!resumeId) return;
    getMatchScore.mutate({ data: { resumeId, jobId } }, {
      onSuccess: (result) => { setMatchResult(result as typeof matchResult); queryClient.invalidateQueries({ queryKey: getGetJobQueryKey(jobId) }); toast({ title: "Match score calculated" }); },
      onError: (err: unknown) => toast({ title: "Error", description: (err as { data?: { error?: string } })?.data?.error ?? "Analysis failed", variant: "destructive" }),
    });
  };

  const handleMissingSkills = () => {
    if (!resumeId) return;
    getMissingSkills.mutate({ data: { resumeId, jobId } }, {
      onSuccess: (result) => setMissingSkillsResult(result as typeof missingSkillsResult),
      onError: (err: unknown) => toast({ title: "Error", description: (err as { data?: { error?: string } })?.data?.error ?? "Analysis failed", variant: "destructive" }),
    });
  };

  const handleTailorResume = () => {
    if (!resumeId) return;
    tailorResume.mutate({ data: { resumeId, jobId } }, {
      onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListTailoredResumesQueryKey({ jobId }) }); toast({ title: "Tailored resume generated" }); },
      onError: (err: unknown) => toast({ title: "Error", description: (err as { data?: { error?: string } })?.data?.error ?? "Generation failed", variant: "destructive" }),
    });
  };

  const handleCoverLetter = () => {
    if (!resumeId) return;
    generateCoverLetter.mutate({ data: { resumeId, jobId } }, {
      onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListCoverLettersQueryKey({ jobId }) }); toast({ title: "Cover letter generated" }); },
      onError: (err: unknown) => toast({ title: "Error", description: (err as { data?: { error?: string } })?.data?.error ?? "Generation failed", variant: "destructive" }),
    });
  };

  const handleAccept = async (trId: number, content: string) => {
    setAcceptingId(trId);
    try {
      let parsed: TailoredResumeData | null = null;
      try { parsed = JSON.parse(content) as TailoredResumeData; } catch { /* raw */ }

      const originalParsed = getOriginalParsed();

      /* 1. Generate Word doc and download */
      const blob = await generateWordDoc(parsed ?? {}, originalParsed, job?.title ?? "Role", job?.company ?? "Company");
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Tailored_Resume_${(job?.company ?? "Company").replace(/\s+/g, "_")}.docx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      /* 2. Save to Resume section */
      const rawText = parsed ? formatResumeAsText(parsed, job?.title ?? "Role", job?.company ?? "Company") : content;
      const filename = `Tailored — ${job?.title ?? "Role"} @ ${job?.company ?? "Company"}.docx`;

      await new Promise<void>((resolve, reject) => {
        createResume.mutate({ data: { filename, rawText } }, {
          onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListResumesQueryKey() }); resolve(); },
          onError: (e) => reject(e),
        });
      });

      setAcceptedResumeIds((prev) => new Set([...prev, trId]));
      toast({ title: "Resume accepted", description: "Word file downloaded and saved to your Resume section." });
    } catch (e) {
      toast({ title: "Error", description: "Failed to save resume.", variant: "destructive" });
    } finally {
      setAcceptingId(null);
    }
  };

  const handleDownloadDoc = async (trId: number, content: string) => {
    if (!acceptedResumeIds.has(trId)) return;
    let parsed: TailoredResumeData | null = null;
    try { parsed = JSON.parse(content) as TailoredResumeData; } catch { /* raw */ }
    const originalParsed = getOriginalParsed();
    const blob = await generateWordDoc(parsed ?? {}, originalParsed, job?.title ?? "Role", job?.company ?? "Company");
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Tailored_Resume_${(job?.company ?? "Company").replace(/\s+/g, "_")}.docx`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDraftEmail = (coverLetterContent: string) => {
    const latestResume = tailoredResumes?.[0];
    if (latestResume && acceptedResumeIds.has(latestResume.id)) {
      void handleDownloadDoc(latestResume.id, latestResume.content);
    }
    const subject = encodeURIComponent(`Application for ${job?.title ?? "the role"} at ${job?.company ?? "your company"}`);
    const resumeNote = latestResume ? "\n\nPlease find my tailored resume attached.\n" : "\n\nPlease find my resume attached.\n";
    const body = encodeURIComponent(`Dear Hiring Manager,\n\n${coverLetterContent}${resumeNote}\nBest regards`);
    window.open(`mailto:?subject=${subject}&body=${body}`, "_blank");
  };

  /* ─── Render ─── */
  if (isLoading) {
    return (
      <div className="space-y-6 max-w-3xl mx-auto">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-48 rounded-xl" />
        <Skeleton className="h-32 rounded-xl" />
      </div>
    );
  }

  if (!job) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <h3 className="text-lg font-medium">Job not found</h3>
        <Button variant="outline" className="mt-4" onClick={() => setLocation("/jobs")}>Back to Jobs</Button>
      </div>
    );
  }

  const currentScore = matchResult?.score ?? job.matchScore;
  const originalParsed = getOriginalParsed();

  return (
    <div className="flex gap-6 items-start max-w-5xl mx-auto">
      {/* ── Main Content ── */}
      <div className="flex-1 min-w-0 space-y-6">
        <Button variant="ghost" size="sm" onClick={() => setLocation("/jobs")} data-testid="btn-back-jobs">
          <ChevronLeft className="w-4 h-4 mr-1" /> Jobs
        </Button>

        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{job.title}</h1>
            <div className="flex items-center gap-2 mt-2 text-muted-foreground">
              <Building2 className="w-4 h-4" />
              <span className="text-base">{job.company}</span>
              <span className="text-xs">&bull; Saved {format(new Date(job.createdAt), "MMM d, yyyy")}</span>
            </div>
          </div>
          {existingApplication ? (
            <Badge className="capitalize px-3 py-1.5 text-xs font-medium flex-shrink-0" variant="outline">
              <Send className="w-3 h-3 mr-1.5" />{existingApplication.status} in tracker
            </Badge>
          ) : (
            <Button size="sm" variant="outline" className="gap-1.5 flex-shrink-0" disabled={createApplication.isPending}
              onClick={() => createApplication.mutate({ data: { jobId, status: "saved" } }, {
                onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListApplicationsQueryKey() }); toast({ title: "Added to tracker" }); },
                onError: () => toast({ title: "Error", description: "Failed to add to tracker.", variant: "destructive" }),
              })}
              data-testid="btn-add-to-tracker"
            >
              {createApplication.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
              Add to Tracker
            </Button>
          )}
        </div>

        {/* Resume Selector */}
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-2"><Zap className="w-4 h-4 text-primary" /><span className="text-sm font-medium">AI Analysis</span></div>
              <ResumeSelector resumes={resumes ?? []} value={selectedResumeId} onChange={setSelectedResumeId} />
            </div>
            {!selectedResumeId && resumes && resumes.length > 0 && (
              <p className="text-xs text-muted-foreground mt-2">Select a resume to enable AI analysis features below.</p>
            )}
          </CardContent>
        </Card>

        {/* Match Score */}
        <div ref={(el) => { sectionRefs.current["match-score"] = el; }}>
          <Card id="match-score">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm flex items-center gap-2"><Target className="w-4 h-4 text-indigo-600" /> Resume Match Score</CardTitle>
                {resumeId && (
                  <Button size="sm" variant="outline" className="gap-1.5 text-xs" disabled={getMatchScore.isPending} onClick={handleMatchScore} data-testid="btn-match-score">
                    {getMatchScore.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                    {getMatchScore.isPending ? "Analyzing..." : "Analyze Match"}
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {currentScore != null ? (
                <div className="space-y-3">
                  <ScoreRing score={currentScore} />
                  {matchResult && (
                    <>
                      <p className="text-sm text-muted-foreground">{matchResult.summary}</p>
                      <div className="grid grid-cols-2 gap-3">
                        <div><p className="text-xs font-semibold text-green-700 mb-1">Strengths</p><ul className="space-y-1">{matchResult.strengths.map((s, i) => <li key={i} className="text-xs text-muted-foreground">✓ {s}</li>)}</ul></div>
                        <div><p className="text-xs font-semibold text-red-600 mb-1">Gaps</p><ul className="space-y-1">{matchResult.gaps.map((g, i) => <li key={i} className="text-xs text-muted-foreground">✗ {g}</li>)}</ul></div>
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">{selectedResumeId ? "Click Analyze Match to see how your resume fits this role." : "Select a resume above to run match analysis."}</p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Gap Analysis */}
        <div ref={(el) => { sectionRefs.current["gap-analysis"] = el; }}>
          <Card id="gap-analysis">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm flex items-center gap-2"><AlertCircle className="w-4 h-4 text-amber-500" /> Gap Analysis</CardTitle>
                {resumeId && (
                  <Button size="sm" variant="outline" className="gap-1.5 text-xs" disabled={getMissingSkills.isPending} onClick={handleMissingSkills} data-testid="btn-gap-analysis">
                    {getMissingSkills.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                    {getMissingSkills.isPending ? "Analyzing..." : "Analyze Gaps"}
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {missingSkillsResult ? (
                <div className="space-y-4">
                  {missingSkillsResult.missingSkills.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold mb-2">Missing Skills</p>
                      <div className="space-y-2">
                        {missingSkillsResult.missingSkills.map((s, i) => (
                          <div key={i} className="flex items-start gap-2 text-xs">
                            <Badge variant={s.importance === "critical" ? "destructive" : "secondary"} className="text-xs shrink-0">{s.importance}</Badge>
                            <div><span className="font-medium">{s.skill}</span><span className="text-muted-foreground"> — {s.suggestion}</span></div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {missingSkillsResult.missingKeywords.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold mb-1">Missing Keywords</p>
                      <div className="flex flex-wrap gap-1">{missingSkillsResult.missingKeywords.map((kw, i) => <span key={i} className="px-2 py-0.5 rounded bg-amber-100 text-amber-700 text-xs">{kw}</span>)}</div>
                    </div>
                  )}
                  {missingSkillsResult.improvements.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold mb-1">Suggestions</p>
                      <ul className="space-y-1">{missingSkillsResult.improvements.map((imp, i) => <li key={i} className="text-xs text-muted-foreground">• {imp}</li>)}</ul>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">{selectedResumeId ? "Click Analyze Gaps to identify missing skills." : "Select a resume to analyze gaps."}</p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Extracted Requirements */}
        <div ref={(el) => { sectionRefs.current["extracted-requirements"] = el; }}>
          <Card id="extracted-requirements">
            <CardHeader className="pb-3"><CardTitle className="text-sm">Extracted Requirements</CardTitle></CardHeader>
            <CardContent>
              {job.extractedRequirements ? (() => {
                try {
                  const req = JSON.parse(job.extractedRequirements!);
                  return (
                    <div className="space-y-3 text-xs">
                      {req.requiredSkills?.length > 0 && (
                        <div>
                          <p className="font-semibold mb-1">Required Skills</p>
                          <div className="flex flex-wrap gap-1">{req.requiredSkills.map((s: string, i: number) => <span key={i} className="px-2 py-0.5 rounded bg-primary/10 text-primary">{s}</span>)}</div>
                        </div>
                      )}
                      {req.experienceRequired && <p className="text-muted-foreground"><span className="font-semibold text-foreground">Experience: </span>{req.experienceRequired}</p>}
                      {req.summary && <p className="text-muted-foreground">{req.summary}</p>}
                    </div>
                  );
                } catch { return <p className="text-sm text-muted-foreground whitespace-pre-wrap">{job.extractedRequirements}</p>; }
              })() : (
                <p className="text-sm text-muted-foreground">Requirements will be extracted automatically when you save a job with a description.</p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Tailored Resume */}
        <div ref={(el) => { sectionRefs.current["tailored-resume"] = el; }}>
          <Card id="tailored-resume">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm flex items-center gap-2">
                  <FileText className="w-4 h-4 text-emerald-600" /> Tailored Resume
                  <span className="text-xs font-normal text-muted-foreground">({tailoredResumes?.length ?? 0} version{tailoredResumes?.length !== 1 ? "s" : ""})</span>
                </CardTitle>
                {resumeId && (
                  <Button size="sm" variant="outline" className="gap-1.5 text-xs" disabled={tailorResume.isPending} onClick={handleTailorResume} data-testid="btn-tailor-resume">
                    {tailorResume.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                    {tailorResume.isPending ? "Generating..." : "Generate"}
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {loadingTailored ? <Skeleton className="h-16" /> : tailoredResumes && tailoredResumes.length > 0 ? (
                <div className="space-y-3">
                  {tailoredResumes.map((tr) => {
                    const isAccepted = acceptedResumeIds.has(tr.id);
                    const isAccepting = acceptingId === tr.id;
                    return (
                      <div key={tr.id} className="border rounded-lg overflow-hidden">
                        {/* Card Header */}
                        <div className="flex items-center justify-between px-3 py-2 bg-muted/30 flex-wrap gap-2">
                          <span className="text-xs text-muted-foreground">{format(new Date(tr.createdAt), "MMM d, yyyy h:mm a")}</span>
                          <div className="flex gap-1.5 flex-wrap items-center">
                            {isAccepted ? (
                              <>
                                <Badge className="bg-green-100 text-green-700 border-green-200 border gap-1 font-medium text-xs">
                                  <CheckCircle2 className="w-3 h-3" /> Accepted
                                </Badge>
                                <Button
                                  variant="ghost" size="sm"
                                  className="text-xs gap-1 h-7 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50"
                                  onClick={() => handleDownloadDoc(tr.id, tr.content)}
                                  data-testid={`btn-download-${tr.id}`}
                                >
                                  <Download className="w-3.5 h-3.5" /> Download .docx
                                </Button>
                              </>
                            ) : (
                              <>
                                <Button
                                  variant="ghost" size="sm"
                                  className="text-xs gap-1 h-7 text-green-600 hover:text-green-700 hover:bg-green-50"
                                  onClick={() => handleAccept(tr.id, tr.content)}
                                  disabled={isAccepting}
                                  data-testid={`btn-accept-${tr.id}`}
                                >
                                  {isAccepting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                                  {isAccepting ? "Saving..." : "Accept"}
                                </Button>
                                <Button
                                  variant="ghost" size="sm"
                                  className="text-xs gap-1 h-7 text-red-500 hover:text-red-600 hover:bg-red-50"
                                  onClick={() => setExpandedTailored(null)}
                                  data-testid={`btn-reject-${tr.id}`}
                                >
                                  <XCircle className="w-3.5 h-3.5" /> Reject
                                </Button>
                                <Button
                                  variant="ghost" size="sm"
                                  className="text-xs gap-1 h-7 text-muted-foreground cursor-not-allowed opacity-50"
                                  disabled
                                  title="Accept the resume to enable download"
                                >
                                  <Download className="w-3.5 h-3.5" /> Download .docx
                                </Button>
                              </>
                            )}
                            <CopyButton text={tr.content} />
                            <Button variant="ghost" size="sm" className="text-xs gap-1 h-7"
                              onClick={() => setExpandedTailored(expandedTailored === tr.id ? null : tr.id)}>
                              {expandedTailored === tr.id ? <><ChevronUp className="w-3.5 h-3.5" /> Collapse</> : <><ChevronDown className="w-3.5 h-3.5" /> View</>}
                            </Button>
                          </div>
                        </div>

                        {/* Preview / expanded */}
                        {expandedTailored !== tr.id && (
                          <div className="p-3 text-xs text-muted-foreground line-clamp-2">
                            {(() => { try { const p = JSON.parse(tr.content) as TailoredResumeData; return p.professionalSummary ?? tr.content; } catch { return tr.content; } })()}
                          </div>
                        )}
                        {expandedTailored === tr.id && (
                          <div className="p-4 border-t">
                            <TailoredResumeViewer content={tr.content} originalParsed={originalParsed} />
                          </div>
                        )}
                      </div>
                    );
                  })}
                  <p className="text-xs text-muted-foreground flex items-start gap-1.5 mt-1">
                    <span className="mt-0.5 text-orange-500">●</span>
                    Orange = AI-added or updated content. Accept to save as .docx to your Resume section.
                  </p>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {selectedResumeId ? "Click Generate to create a tailored resume for this role." : "Select a resume to generate a tailored version."}
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Cover Letter */}
        <div ref={(el) => { sectionRefs.current["cover-letter"] = el; }}>
          <Card id="cover-letter">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Mail className="w-4 h-4 text-blue-600" /> Cover Letter
                  <span className="text-xs font-normal text-muted-foreground">({coverLetters?.length ?? 0} version{coverLetters?.length !== 1 ? "s" : ""})</span>
                </CardTitle>
                <div className="flex items-center gap-2 flex-shrink-0">
                  {selectedResumeId && (!coverLetters || coverLetters.length === 0) && (
                    <Button size="sm" variant="outline" className="gap-1.5 text-xs" disabled={generateCoverLetter.isPending} onClick={handleCoverLetter} data-testid="btn-cover-letter">
                      {generateCoverLetter.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                      {generateCoverLetter.isPending ? "Generating..." : "Generate"}
                    </Button>
                  )}
                  {selectedResumeId && coverLetters && coverLetters.length > 0 && (
                    <Button size="sm" variant="outline" className="gap-1.5 text-xs" disabled={generateCoverLetter.isPending} onClick={handleCoverLetter} data-testid="btn-regenerate-cover-letter">
                      {generateCoverLetter.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                      {generateCoverLetter.isPending ? "Generating..." : "Regenerate"}
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {loadingCover ? <Skeleton className="h-16" /> : coverLetters && coverLetters.length > 0 ? (
                <div className="space-y-3">
                  {coverLetters.map((cl) => (
                    <div key={cl.id} className="border rounded-lg overflow-hidden">
                      <div className="flex items-center justify-between px-3 py-2 bg-muted/30">
                        <span className="text-xs text-muted-foreground">{format(new Date(cl.createdAt), "MMM d, yyyy h:mm a")}</span>
                        <div className="flex gap-1.5 flex-wrap">
                          <Button variant="ghost" size="sm" className="text-xs gap-1 h-7 text-blue-600 hover:text-blue-700 hover:bg-blue-50" onClick={() => handleDraftEmail(cl.content)} data-testid={`btn-draft-email-${cl.id}`}>
                            <Send className="w-3.5 h-3.5" /> Draft Email
                          </Button>
                          <CopyButton text={cl.content} />
                          <Button variant="ghost" size="sm" className="text-xs gap-1 h-7" onClick={() => setExpandedCover(expandedCover === cl.id ? null : cl.id)}>
                            {expandedCover === cl.id ? <><ChevronUp className="w-3.5 h-3.5" /> Collapse</> : <><ChevronDown className="w-3.5 h-3.5" /> View</>}
                          </Button>
                        </div>
                      </div>
                      {expandedCover === cl.id && <div className="p-3 text-xs text-foreground whitespace-pre-wrap leading-relaxed max-h-96 overflow-y-auto">{cl.content}</div>}
                      {expandedCover !== cl.id && <div className="p-3 text-xs text-muted-foreground line-clamp-2">{cl.content}</div>}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">{selectedResumeId ? "Click Generate to create a personalized cover letter." : "Select a resume to generate a cover letter."}</p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Full JD */}
        <div ref={(el) => { sectionRefs.current["full-jd"] = el; }}>
          <Card id="full-jd">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Full Job Description</CardTitle>
              <CardDescription className="text-xs">As pasted</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">{job.jdText}</p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* ── Right Sidebar Nav ── */}
      <aside className="hidden xl:block w-48 flex-shrink-0">
        <PageNav activeSection={activeSection} />
      </aside>
    </div>
  );
}
