import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListInterviewPreps,
  useListJobs,
  useListResumes,
  useGetJob,
  useGenerateInterviewPrep,
  getListInterviewPrepsQueryKey,
  getGetJobQueryKey,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import {
  MessageSquare, Plus, ChevronDown, ChevronUp, Sparkles, Building2,
  Calendar, Loader2, Brain, Wrench, HelpCircle, Search, Lightbulb,
  CheckCircle2, Target,
} from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

// ── Types ─────────────────────────────────────────────────────────────────────
interface StarAnswer {
  situation: string;
  task: string;
  action: string;
  result: string;
}
interface BehavioralQuestion {
  question: string;
  starAnswer: StarAnswer;
  tip: string;
}
interface TechnicalQuestion {
  question: string;
  keyPoints: string[];
  sampleAnswer: string;
}
interface PrepContent {
  behavioralQuestions: BehavioralQuestion[];
  technicalQuestions: TechnicalQuestion[];
  questionsToAsk: string[];
  companyResearchTips: string[];
  overallTips: string[];
}

function parseContent(raw: string): PrepContent | null {
  try {
    const cleaned = raw.trim()
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```\s*$/i, "")
      .trim();
    return JSON.parse(cleaned) as PrepContent;
  } catch {
    return null;
  }
}

// ── Star Answer ───────────────────────────────────────────────────────────────
const STAR_COLORS: Record<keyof StarAnswer, string> = {
  situation: "bg-blue-50 border-blue-200 text-blue-900",
  task:      "bg-violet-50 border-violet-200 text-violet-900",
  action:    "bg-amber-50 border-amber-200 text-amber-900",
  result:    "bg-green-50 border-green-200 text-green-900",
};
const STAR_LABELS: Record<keyof StarAnswer, string> = {
  situation: "S — Situation",
  task:      "T — Task",
  action:    "A — Action",
  result:    "R — Result",
};

function StarCard({ answer }: { answer: StarAnswer }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3">
      {(Object.keys(STAR_LABELS) as (keyof StarAnswer)[]).map((key) => (
        <div key={key} className={`rounded-lg border p-3 ${STAR_COLORS[key]}`}>
          <p className="text-[10px] font-bold uppercase tracking-wider mb-1 opacity-70">
            {STAR_LABELS[key]}
          </p>
          <p className="text-xs leading-relaxed">{answer[key]}</p>
        </div>
      ))}
    </div>
  );
}

// ── Behavioral Question ───────────────────────────────────────────────────────
function BehavioralItem({ q, index }: { q: BehavioralQuestion; index: number }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-lg border bg-card overflow-hidden">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full text-left flex items-start gap-3 px-4 py-3 hover:bg-muted/40 transition-colors"
      >
        <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center mt-0.5">
          {index + 1}
        </span>
        <span className="flex-1 text-sm font-medium leading-snug">{q.question}</span>
        {open ? <ChevronUp className="w-4 h-4 text-muted-foreground flex-shrink-0 mt-0.5" /> : <ChevronDown className="w-4 h-4 text-muted-foreground flex-shrink-0 mt-0.5" />}
      </button>
      {open && (
        <div className="px-4 pb-4 border-t bg-muted/20">
          <StarCard answer={q.starAnswer} />
          {q.tip && (
            <div className="mt-3 flex items-start gap-2 rounded-md bg-primary/5 border border-primary/15 p-2.5">
              <Lightbulb className="w-3.5 h-3.5 text-primary flex-shrink-0 mt-0.5" />
              <p className="text-xs text-muted-foreground leading-relaxed"><span className="font-semibold text-primary">Tip:</span> {q.tip}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Technical Question ────────────────────────────────────────────────────────
function TechnicalItem({ q, index }: { q: TechnicalQuestion; index: number }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-lg border bg-card overflow-hidden">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full text-left flex items-start gap-3 px-4 py-3 hover:bg-muted/40 transition-colors"
      >
        <span className="flex-shrink-0 w-6 h-6 rounded-full bg-amber-100 text-amber-700 text-xs font-bold flex items-center justify-center mt-0.5">
          {index + 1}
        </span>
        <span className="flex-1 text-sm font-medium leading-snug">{q.question}</span>
        {open ? <ChevronUp className="w-4 h-4 text-muted-foreground flex-shrink-0 mt-0.5" /> : <ChevronDown className="w-4 h-4 text-muted-foreground flex-shrink-0 mt-0.5" />}
      </button>
      {open && (
        <div className="px-4 pb-4 border-t bg-muted/20 space-y-3">
          {q.keyPoints?.length > 0 && (
            <div className="mt-3">
              <p className="text-xs font-semibold text-foreground mb-2">Key points to cover</p>
              <ul className="space-y-1.5">
                {q.keyPoints.map((pt, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-muted-foreground">
                    <CheckCircle2 className="w-3.5 h-3.5 text-green-500 flex-shrink-0 mt-0.5" />
                    {pt}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {q.sampleAnswer && (
            <div className="rounded-md bg-amber-50 border border-amber-200 p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700 mb-1">Sample approach</p>
              <p className="text-xs text-amber-900 leading-relaxed">{q.sampleAnswer}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Section wrapper ───────────────────────────────────────────────────────────
function Section({
  icon,
  title,
  badge,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  badge?: number;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        {icon}
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        {badge != null && (
          <Badge variant="secondary" className="text-xs px-1.5 py-0 h-5">{badge}</Badge>
        )}
      </div>
      {children}
    </div>
  );
}

// ── Structured Content ────────────────────────────────────────────────────────
function StructuredPrep({ data }: { data: PrepContent }) {
  return (
    <div className="space-y-6">
      {data.behavioralQuestions?.length > 0 && (
        <Section
          icon={<Brain className="w-4 h-4 text-primary" />}
          title="Behavioral Questions"
          badge={data.behavioralQuestions.length}
        >
          <div className="space-y-2">
            {data.behavioralQuestions.map((q, i) => (
              <BehavioralItem key={i} q={q} index={i} />
            ))}
          </div>
        </Section>
      )}

      {data.technicalQuestions?.length > 0 && (
        <Section
          icon={<Wrench className="w-4 h-4 text-amber-600" />}
          title="Technical Questions"
          badge={data.technicalQuestions.length}
        >
          <div className="space-y-2">
            {data.technicalQuestions.map((q, i) => (
              <TechnicalItem key={i} q={q} index={i} />
            ))}
          </div>
        </Section>
      )}

      {data.questionsToAsk?.length > 0 && (
        <Section
          icon={<HelpCircle className="w-4 h-4 text-violet-600" />}
          title="Questions to Ask the Interviewer"
          badge={data.questionsToAsk.length}
        >
          <ul className="space-y-1.5">
            {data.questionsToAsk.map((q, i) => (
              <li key={i} className="flex items-start gap-2 rounded-md border bg-violet-50 border-violet-100 px-3 py-2 text-xs text-violet-900">
                <span className="font-bold text-violet-400 flex-shrink-0">{i + 1}.</span>
                {q}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {data.companyResearchTips?.length > 0 && (
        <Section
          icon={<Search className="w-4 h-4 text-cyan-600" />}
          title="Company Research Tips"
        >
          <ul className="space-y-1.5">
            {data.companyResearchTips.map((tip, i) => (
              <li key={i} className="flex items-start gap-2 text-xs text-muted-foreground">
                <Target className="w-3.5 h-3.5 text-cyan-500 flex-shrink-0 mt-0.5" />
                {tip}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {data.overallTips?.length > 0 && (
        <Section
          icon={<Lightbulb className="w-4 h-4 text-green-600" />}
          title="Overall Tips"
        >
          <div className="rounded-lg border border-green-200 bg-green-50 p-3 space-y-2">
            {data.overallTips.map((tip, i) => (
              <div key={i} className="flex items-start gap-2 text-xs text-green-900">
                <CheckCircle2 className="w-3.5 h-3.5 text-green-600 flex-shrink-0 mt-0.5" />
                {tip}
              </div>
            ))}
          </div>
        </Section>
      )}
    </div>
  );
}

// ── Prep Session Card ─────────────────────────────────────────────────────────
function PrepSessionCard({ prep }: { prep: { id: number; jobId: number; content: string; createdAt: string } }) {
  const [expanded, setExpanded] = useState(false);
  const parsed = parseContent(prep.content);

  const { data: job } = useGetJob(prep.jobId, {
    query: { enabled: !!prep.jobId, queryKey: getGetJobQueryKey(prep.jobId) },
  });

  return (
    <Card data-testid={`card-interview-prep-${prep.id}`}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <CardTitle className="text-base truncate">{job?.title ?? `Job #${prep.jobId}`}</CardTitle>
            <CardDescription className="flex items-center gap-3 mt-1 text-xs">
              {job && (
                <span className="flex items-center gap-1">
                  <Building2 className="w-3 h-3" />
                  {job.company}
                </span>
              )}
              <span className="flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                {format(new Date(prep.createdAt), "MMM d, yyyy")}
              </span>
              {parsed && (
                <span className="flex items-center gap-1.5">
                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 gap-1">
                    <Brain className="w-2.5 h-2.5" />
                    {(parsed.behavioralQuestions?.length ?? 0) + (parsed.technicalQuestions?.length ?? 0)} questions
                  </Badge>
                </span>
              )}
            </CardDescription>
          </div>
          <Button
            variant={expanded ? "secondary" : "outline"}
            size="sm"
            onClick={() => setExpanded((v) => !v)}
            className="text-xs gap-1 flex-shrink-0"
            data-testid={`btn-expand-prep-${prep.id}`}
          >
            {expanded ? (
              <><ChevronUp className="w-3.5 h-3.5" /> Collapse</>
            ) : (
              <><ChevronDown className="w-3.5 h-3.5" /> View Prep</>
            )}
          </Button>
        </div>
      </CardHeader>

      {!expanded && (
        <CardContent className="pt-0">
          {parsed ? (
            <div className="flex flex-wrap gap-1.5">
              {parsed.behavioralQuestions?.length > 0 && (
                <span className="inline-flex items-center gap-1 text-xs bg-primary/8 text-primary px-2 py-0.5 rounded-full border border-primary/15">
                  <Brain className="w-3 h-3" /> {parsed.behavioralQuestions.length} behavioral
                </span>
              )}
              {parsed.technicalQuestions?.length > 0 && (
                <span className="inline-flex items-center gap-1 text-xs bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full border border-amber-200">
                  <Wrench className="w-3 h-3" /> {parsed.technicalQuestions.length} technical
                </span>
              )}
              {parsed.questionsToAsk?.length > 0 && (
                <span className="inline-flex items-center gap-1 text-xs bg-violet-50 text-violet-700 px-2 py-0.5 rounded-full border border-violet-200">
                  <HelpCircle className="w-3 h-3" /> {parsed.questionsToAsk.length} to ask
                </span>
              )}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground line-clamp-2">{prep.content}</p>
          )}
        </CardContent>
      )}

      {expanded && (
        <CardContent className="pt-0 border-t">
          <div className="pt-4">
            {parsed ? (
              <StructuredPrep data={parsed} />
            ) : (
              <div className="bg-muted/40 rounded-lg p-4">
                <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">{prep.content}</p>
              </div>
            )}
          </div>
        </CardContent>
      )}
    </Card>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────
export default function InterviewPrepPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [selectedJobId, setSelectedJobId] = useState<string>("");
  const [selectedResumeId, setSelectedResumeId] = useState<string>("");

  const { data: preps, isLoading } = useListInterviewPreps({
    query: { queryKey: getListInterviewPrepsQueryKey() },
  });
  const { data: jobs } = useListJobs();
  const { data: resumes } = useListResumes();
  const generatePrep = useGenerateInterviewPrep();

  const handleGenerate = () => {
    const jobId = parseInt(selectedJobId, 10);
    const resumeIdNum = selectedResumeId && selectedResumeId !== "none" ? parseInt(selectedResumeId, 10) : undefined;
    if (!jobId) return;
    const body = resumeIdNum ? { jobId, resumeId: resumeIdNum } : { jobId };
    generatePrep.mutate(
      { data: body },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListInterviewPrepsQueryKey() });
          setOpen(false);
          setSelectedJobId("");
          setSelectedResumeId("");
          toast({ title: "Interview prep generated!", description: "Your personalized prep session is ready." });
        },
        onError: (err: unknown) => {
          const msg = (err as { data?: { error?: string }; message?: string })?.data?.error ?? (err as { message?: string })?.message ?? "Generation failed. Please try again.";
          toast({ title: "Error", description: msg, variant: "destructive" });
        },
      },
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Interview Prep</h1>
          <p className="text-muted-foreground mt-1">AI-generated prep sessions tailored to each job.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2" data-testid="btn-new-prep-session">
              <Plus className="w-4 h-4" />
              New Prep Session
            </Button>
          </DialogTrigger>
          <DialogContent aria-describedby="prep-dialog-description">
            <DialogHeader>
              <DialogTitle>Generate Interview Prep</DialogTitle>
            </DialogHeader>
            <p id="prep-dialog-description" className="text-sm text-muted-foreground -mt-2 mb-1">
              AI will analyze the job description and generate likely questions, ideal answers, and tips tailored to this role.
            </p>
            <div className="space-y-4 py-2">
              <div className="space-y-2">
                <Label>Select a Job <span className="text-destructive">*</span></Label>
                <Select value={selectedJobId} onValueChange={setSelectedJobId}>
                  <SelectTrigger data-testid="select-prep-job">
                    <SelectValue placeholder="Choose a job..." />
                  </SelectTrigger>
                  <SelectContent>
                    {(jobs ?? []).map((job) => (
                      <SelectItem key={job.id} value={String(job.id)}>
                        {job.title} — {job.company}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {resumes && resumes.length > 0 && (
                <div className="space-y-2">
                  <Label>Resume <span className="text-muted-foreground text-xs">(optional — enhances questions)</span></Label>
                  <Select value={selectedResumeId} onValueChange={setSelectedResumeId}>
                    <SelectTrigger data-testid="select-prep-resume">
                      <SelectValue placeholder="Use resume for personalization..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No resume</SelectItem>
                      {resumes.map((r) => (
                        <SelectItem key={r.id} value={String(r.id)}>{r.filename}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="rounded-lg border border-primary/20 bg-primary/5 p-3">
                <div className="flex items-start gap-2">
                  <Sparkles className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-muted-foreground">
                    AI generates 3 behavioral questions with STAR answers, 3 technical questions, questions to ask the interviewer, research tips, and overall guidance. Takes about 30 seconds.
                  </p>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={generatePrep.isPending}>
                  Cancel
                </Button>
                <Button
                  onClick={handleGenerate}
                  disabled={!selectedJobId || generatePrep.isPending}
                  className="gap-2"
                  data-testid="btn-generate-prep"
                >
                  {generatePrep.isPending ? (
                    <><Loader2 className="w-4 h-4 animate-spin" /> Generating...</>
                  ) : (
                    <><Sparkles className="w-4 h-4" /> Generate Prep</>
                  )}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => <Skeleton key={i} className="h-36 rounded-xl" />)}
        </div>
      ) : !preps || preps.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center border border-dashed rounded-xl bg-muted/20">
          <MessageSquare className="w-12 h-12 text-muted-foreground mb-4 opacity-50" />
          <h3 className="text-lg font-medium">No prep sessions yet</h3>
          <p className="text-sm text-muted-foreground mt-2 max-w-sm">
            Create a prep session for any saved job and get AI-generated questions, answers, and research tips.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {preps.map((prep) => (
            <PrepSessionCard key={prep.id} prep={prep} />
          ))}
        </div>
      )}
    </div>
  );
}
