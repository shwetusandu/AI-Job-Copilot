import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetJob,
  useListTailoredResumes,
  useListCoverLetters,
  useListResumes,
  useListApplications,
  useCreateApplication,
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
} from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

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
          <circle
            cx="18" cy="18" r="15.9" fill="none" strokeWidth="3"
            strokeDasharray={`${score} ${100 - score}`}
            strokeLinecap="round"
            className={color.replace("text-", "stroke-")}
          />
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
  const copy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <Button variant="outline" size="sm" className="gap-1.5 text-xs" onClick={copy}>
      {copied ? <><CheckCheck className="w-3.5 h-3.5 text-green-500" /> Copied</> : <><Copy className="w-3.5 h-3.5" /> Copy</>}
    </Button>
  );
}

function ResumeSelector({ resumes, value, onChange }: { resumes: { id: number; filename: string }[]; value: string; onChange: (v: string) => void }) {
  if (resumes.length === 0) {
    return <p className="text-xs text-muted-foreground">Upload a resume first to use AI features.</p>;
  }
  return (
    <div className="flex items-center gap-2">
      <Label className="text-xs whitespace-nowrap">Resume:</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="h-7 text-xs w-48">
          <SelectValue placeholder="Select resume..." />
        </SelectTrigger>
        <SelectContent>
          {resumes.map((r) => (
            <SelectItem key={r.id} value={String(r.id)} className="text-xs">{r.filename}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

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

  const { data: job, isLoading } = useGetJob(jobId, {
    query: { enabled: !!jobId, queryKey: getGetJobQueryKey(jobId) },
  });

  const { data: applications } = useListApplications({
    query: { queryKey: getListApplicationsQueryKey() },
  });
  const createApplication = useCreateApplication();
  const existingApplication = applications?.find((a) => a.jobId === jobId);

  // Restore persisted AI results from DB on page load
  useEffect(() => {
    if (!job) return;
    if (job.matchScoreData && matchResult === null) {
      try {
        const parsed = JSON.parse(job.matchScoreData) as typeof matchResult;
        setMatchResult(parsed);
      } catch { /* ignore malformed */ }
    }
    if (job.missingSkillsData && missingSkillsResult === null) {
      try {
        const parsed = JSON.parse(job.missingSkillsData) as typeof missingSkillsResult;
        setMissingSkillsResult(parsed);
      } catch { /* ignore malformed */ }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job]);
  const { data: tailoredResumes, isLoading: loadingTailored } = useListTailoredResumes(
    { jobId },
    { query: { enabled: !!jobId, queryKey: getListTailoredResumesQueryKey({ jobId }) } },
  );
  const { data: coverLetters, isLoading: loadingCover } = useListCoverLetters(
    { jobId },
    { query: { enabled: !!jobId, queryKey: getListCoverLettersQueryKey({ jobId }) } },
  );
  const { data: resumes } = useListResumes({ query: { queryKey: getListResumesQueryKey() } });

  const getMatchScore = useGetMatchScore();
  const getMissingSkills = useGetMissingSkills();
  const tailorResume = useTailorResume();
  const generateCoverLetter = useGenerateCoverLetter();

  const resumeId = selectedResumeId ? parseInt(selectedResumeId, 10) : null;

  const handleMatchScore = () => {
    if (!resumeId) return;
    getMatchScore.mutate(
      { data: { resumeId, jobId } },
      {
        onSuccess: (result) => {
          setMatchResult(result as typeof matchResult);
          queryClient.invalidateQueries({ queryKey: getGetJobQueryKey(jobId) });
          toast({ title: "Match score calculated" });
        },
        onError: (err: unknown) => {
          const msg = (err as { data?: { error?: string }; message?: string })?.data?.error ?? (err as { message?: string })?.message ?? "Analysis failed";
          toast({ title: "Error", description: msg, variant: "destructive" });
        },
      },
    );
  };

  const handleMissingSkills = () => {
    if (!resumeId) return;
    getMissingSkills.mutate(
      { data: { resumeId, jobId } },
      {
        onSuccess: (result) => {
          setMissingSkillsResult(result as typeof missingSkillsResult);
        },
        onError: (err: unknown) => {
          const msg = (err as { data?: { error?: string }; message?: string })?.data?.error ?? (err as { message?: string })?.message ?? "Analysis failed";
          toast({ title: "Error", description: msg, variant: "destructive" });
        },
      },
    );
  };

  const handleTailorResume = () => {
    if (!resumeId) return;
    tailorResume.mutate(
      { data: { resumeId, jobId } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListTailoredResumesQueryKey({ jobId }) });
          toast({ title: "Tailored resume generated", description: "Scroll down to see your tailored resume." });
        },
        onError: (err: unknown) => {
          const msg = (err as { data?: { error?: string }; message?: string })?.data?.error ?? (err as { message?: string })?.message ?? "Generation failed";
          toast({ title: "Error", description: msg, variant: "destructive" });
        },
      },
    );
  };

  const handleCoverLetter = () => {
    if (!resumeId) return;
    generateCoverLetter.mutate(
      { data: { resumeId, jobId } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListCoverLettersQueryKey({ jobId }) });
          toast({ title: "Cover letter generated" });
        },
        onError: (err: unknown) => {
          const msg = (err as { data?: { error?: string }; message?: string })?.data?.error ?? (err as { message?: string })?.message ?? "Generation failed";
          toast({ title: "Error", description: msg, variant: "destructive" });
        },
      },
    );
  };

  const handleDraftEmail = (coverLetterContent: string) => {
    const selectedResume = resumes?.find((r) => String(r.id) === selectedResumeId);
    const resumeLine = selectedResume ? `\n\nPlease find my resume (${selectedResume.filename}) attached.\n` : "\n\nPlease find my resume attached.\n";
    const subject = encodeURIComponent(`Application for ${job?.title ?? "the role"} at ${job?.company ?? "your company"}`);
    const body = encodeURIComponent(`Dear Hiring Manager,\n\n${coverLetterContent}${resumeLine}\nBest regards`);
    window.open(`mailto:?subject=${subject}&body=${body}`, "_blank");
  };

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

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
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
          <div className="flex items-center gap-2 flex-shrink-0">
            <Badge className="capitalize px-3 py-1.5 text-xs font-medium" variant="outline">
              <Send className="w-3 h-3 mr-1.5" />
              {existingApplication.status} in tracker
            </Badge>
          </div>
        ) : (
          <Button
            size="sm"
            variant="outline"
            className="gap-1.5 flex-shrink-0"
            disabled={createApplication.isPending}
            onClick={() => {
              createApplication.mutate(
                { data: { jobId, status: "saved" } },
                {
                  onSuccess: () => {
                    queryClient.invalidateQueries({ queryKey: getListApplicationsQueryKey() });
                    toast({ title: "Added to tracker", description: "Track this application in the Applications page." });
                  },
                  onError: () => {
                    toast({ title: "Error", description: "Failed to add to tracker.", variant: "destructive" });
                  },
                },
              );
            }}
            data-testid="btn-add-to-tracker"
          >
            {createApplication.isPending ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Plus className="w-3.5 h-3.5" />
            )}
            Add to Tracker
          </Button>
        )}
      </div>

      {/* Resume Selector */}
      <Card className="border-primary/30 bg-primary/5">
        <CardContent className="pt-4 pb-4">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium">AI Analysis</span>
            </div>
            <ResumeSelector resumes={resumes ?? []} value={selectedResumeId} onChange={setSelectedResumeId} />
          </div>
          {!selectedResumeId && resumes && resumes.length > 0 && (
            <p className="text-xs text-muted-foreground mt-2">Select a resume to enable AI analysis features below.</p>
          )}
        </CardContent>
      </Card>

      {/* Match Score */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm flex items-center gap-2">
              <Target className="w-4 h-4 text-indigo-600" /> Resume Match Score
            </CardTitle>
            {resumeId && (
              <Button
                size="sm"
                variant="outline"
                className="gap-1.5 text-xs"
                disabled={getMatchScore.isPending || !selectedResumeId}
                onClick={handleMatchScore}
                data-testid="btn-match-score"
              >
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
                    <div>
                      <p className="text-xs font-semibold text-green-700 mb-1">Strengths</p>
                      <ul className="space-y-1">
                        {matchResult.strengths.map((s, i) => <li key={i} className="text-xs text-muted-foreground">✓ {s}</li>)}
                      </ul>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-red-600 mb-1">Gaps</p>
                      <ul className="space-y-1">
                        {matchResult.gaps.map((g, i) => <li key={i} className="text-xs text-muted-foreground">✗ {g}</li>)}
                      </ul>
                    </div>
                  </div>
                </>
              )}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              {selectedResumeId ? "Click Analyze Match to see how your resume fits this role." : "Select a resume above to run match analysis."}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Missing Skills / Gap Analysis */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-500" /> Gap Analysis
            </CardTitle>
            {resumeId && (
              <Button
                size="sm"
                variant="outline"
                className="gap-1.5 text-xs"
                disabled={getMissingSkills.isPending || !selectedResumeId}
                onClick={handleMissingSkills}
                data-testid="btn-gap-analysis"
              >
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
                        <Badge variant={s.importance === "critical" ? "destructive" : "secondary"} className="text-xs shrink-0">
                          {s.importance}
                        </Badge>
                        <div>
                          <span className="font-medium">{s.skill}</span>
                          <span className="text-muted-foreground"> — {s.suggestion}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {missingSkillsResult.missingKeywords.length > 0 && (
                <div>
                  <p className="text-xs font-semibold mb-1">Missing Keywords</p>
                  <div className="flex flex-wrap gap-1">
                    {missingSkillsResult.missingKeywords.map((kw, i) => (
                      <span key={i} className="px-2 py-0.5 rounded bg-amber-100 text-amber-700 text-xs">{kw}</span>
                    ))}
                  </div>
                </div>
              )}
              {missingSkillsResult.improvements.length > 0 && (
                <div>
                  <p className="text-xs font-semibold mb-1">Suggestions</p>
                  <ul className="space-y-1">
                    {missingSkillsResult.improvements.map((imp, i) => <li key={i} className="text-xs text-muted-foreground">• {imp}</li>)}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              {selectedResumeId ? "Click Analyze Gaps to identify missing skills." : "Select a resume to analyze gaps."}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Extracted Requirements */}
      {job.extractedRequirements && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Extracted Requirements</CardTitle>
          </CardHeader>
          <CardContent>
            {(() => {
              try {
                const req = JSON.parse(job.extractedRequirements!);
                return (
                  <div className="space-y-3 text-xs">
                    {req.requiredSkills?.length > 0 && (
                      <div>
                        <p className="font-semibold mb-1">Required Skills</p>
                        <div className="flex flex-wrap gap-1">
                          {req.requiredSkills.map((s: string, i: number) => (
                            <span key={i} className="px-2 py-0.5 rounded bg-primary/10 text-primary">{s}</span>
                          ))}
                        </div>
                      </div>
                    )}
                    {req.experienceRequired && <p className="text-muted-foreground"><span className="font-semibold text-foreground">Experience: </span>{req.experienceRequired}</p>}
                    {req.summary && <p className="text-muted-foreground">{req.summary}</p>}
                  </div>
                );
              } catch {
                return <p className="text-sm text-muted-foreground whitespace-pre-wrap">{job.extractedRequirements}</p>;
              }
            })()}
          </CardContent>
        </Card>
      )}

      {/* Tailored Resume */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm flex items-center gap-2">
              <FileText className="w-4 h-4 text-emerald-600" /> Tailored Resume
              <span className="text-xs font-normal text-muted-foreground">({tailoredResumes?.length ?? 0} version{tailoredResumes?.length !== 1 ? "s" : ""})</span>
            </CardTitle>
            {resumeId && (
              <Button
                size="sm"
                variant="outline"
                className="gap-1.5 text-xs"
                disabled={tailorResume.isPending || !selectedResumeId}
                onClick={handleTailorResume}
                data-testid="btn-tailor-resume"
              >
                {tailorResume.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                {tailorResume.isPending ? "Generating..." : "Generate"}
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {loadingTailored ? (
            <Skeleton className="h-16" />
          ) : tailoredResumes && tailoredResumes.length > 0 ? (
            <div className="space-y-3">
              {tailoredResumes.map((tr) => (
                <div key={tr.id} className="border rounded-lg overflow-hidden">
                  <div className="flex items-center justify-between px-3 py-2 bg-muted/30">
                    <span className="text-xs text-muted-foreground">{format(new Date(tr.createdAt), "MMM d, yyyy h:mm a")}</span>
                    <div className="flex gap-2">
                      <CopyButton text={tr.content} />
                      <Button variant="ghost" size="sm" className="text-xs gap-1 h-7" onClick={() => setExpandedTailored(expandedTailored === tr.id ? null : tr.id)}>
                        {expandedTailored === tr.id ? <><ChevronUp className="w-3.5 h-3.5" /> Collapse</> : <><ChevronDown className="w-3.5 h-3.5" /> View</>}
                      </Button>
                    </div>
                  </div>
                  {expandedTailored === tr.id && (
                    <div className="p-3 text-xs text-foreground whitespace-pre-wrap leading-relaxed max-h-96 overflow-y-auto">{tr.content}</div>
                  )}
                  {expandedTailored !== tr.id && (
                    <div className="p-3 text-xs text-muted-foreground line-clamp-2">{tr.content}</div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              {selectedResumeId ? "Click Generate to create a tailored resume for this role." : "Select a resume to generate a tailored version."}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Cover Letter */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Mail className="w-4 h-4 text-blue-600" /> Cover Letter
              <span className="text-xs font-normal text-muted-foreground">({coverLetters?.length ?? 0} version{coverLetters?.length !== 1 ? "s" : ""})</span>
            </CardTitle>
            <div className="flex items-center gap-2 flex-shrink-0">
              {/* Generate — only when no cover letters yet */}
              {selectedResumeId && (!coverLetters || coverLetters.length === 0) && (
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-1.5 text-xs"
                  disabled={generateCoverLetter.isPending}
                  onClick={handleCoverLetter}
                  data-testid="btn-cover-letter"
                >
                  {generateCoverLetter.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  {generateCoverLetter.isPending ? "Generating..." : "Generate"}
                </Button>
              )}
              {/* Regenerate — shown when at least one version exists */}
              {selectedResumeId && coverLetters && coverLetters.length > 0 && (
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-1.5 text-xs"
                  disabled={generateCoverLetter.isPending}
                  onClick={handleCoverLetter}
                  data-testid="btn-regenerate-cover-letter"
                >
                  {generateCoverLetter.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                  {generateCoverLetter.isPending ? "Generating..." : "Regenerate"}
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loadingCover ? (
            <Skeleton className="h-16" />
          ) : coverLetters && coverLetters.length > 0 ? (
            <div className="space-y-3">
              {coverLetters.map((cl) => (
                <div key={cl.id} className="border rounded-lg overflow-hidden">
                  <div className="flex items-center justify-between px-3 py-2 bg-muted/30">
                    <span className="text-xs text-muted-foreground">{format(new Date(cl.createdAt), "MMM d, yyyy h:mm a")}</span>
                    <div className="flex gap-1.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-xs gap-1 h-7 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                        onClick={() => handleDraftEmail(cl.content)}
                        data-testid={`btn-draft-email-${cl.id}`}
                        title="Open a pre-filled email draft in your mail client"
                      >
                        <Send className="w-3.5 h-3.5" /> Draft Email
                      </Button>
                      <CopyButton text={cl.content} />
                      <Button variant="ghost" size="sm" className="text-xs gap-1 h-7" onClick={() => setExpandedCover(expandedCover === cl.id ? null : cl.id)}>
                        {expandedCover === cl.id ? <><ChevronUp className="w-3.5 h-3.5" /> Collapse</> : <><ChevronDown className="w-3.5 h-3.5" /> View</>}
                      </Button>
                    </div>
                  </div>
                  {expandedCover === cl.id && (
                    <div className="p-3 text-xs text-foreground whitespace-pre-wrap leading-relaxed max-h-96 overflow-y-auto">{cl.content}</div>
                  )}
                  {expandedCover !== cl.id && (
                    <div className="p-3 text-xs text-muted-foreground line-clamp-2">{cl.content}</div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              {selectedResumeId ? "Click Generate to create a personalized cover letter." : "Select a resume to generate a cover letter."}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Full JD */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Full Job Description</CardTitle>
          <CardDescription className="text-xs">As pasted</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">{job.jdText}</p>
        </CardContent>
      </Card>
    </div>
  );
}
