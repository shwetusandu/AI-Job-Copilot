import { useParams, useLocation } from "wouter";
import {
  useGetJob,
  useListTailoredResumes,
  useListCoverLetters,
  getGetJobQueryKey,
  getListTailoredResumesQueryKey,
  getListCoverLettersQueryKey,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  Building2,
  ChevronLeft,
  FileText,
  Mail,
  Target,
  Sparkles,
  Lock,
} from "lucide-react";
import { format } from "date-fns";

export default function JobDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const jobId = parseInt(id ?? "0", 10);

  const { data: job, isLoading } = useGetJob(jobId, {
    query: { enabled: !!jobId, queryKey: getGetJobQueryKey(jobId) },
  });

  const { data: tailoredResumes } = useListTailoredResumes(
    { jobId },
    { query: { enabled: !!jobId, queryKey: getListTailoredResumesQueryKey({ jobId }) } },
  );

  const { data: coverLetters } = useListCoverLetters(
    { jobId },
    { query: { enabled: !!jobId, queryKey: getListCoverLettersQueryKey({ jobId }) } },
  );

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
        <Button variant="outline" className="mt-4" onClick={() => setLocation("/jobs")}>
          Back to Jobs
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => setLocation("/jobs")} data-testid="btn-back-jobs">
          <ChevronLeft className="w-4 h-4 mr-1" />
          Jobs
        </Button>
      </div>

      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">{job.title}</h1>
        <div className="flex items-center gap-2 mt-2 text-muted-foreground">
          <Building2 className="w-4 h-4" />
          <span className="text-base">{job.company}</span>
          <span className="text-xs text-muted-foreground">
            &bull; Saved {format(new Date(job.createdAt), "MMM d, yyyy")}
          </span>
        </div>
      </div>

      {/* Match Score */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm flex items-center gap-2">
              <Target className="w-4 h-4 text-indigo-600" />
              Resume Match Score
            </CardTitle>
            {job.matchScore != null ? (
              <Badge className="bg-indigo-100 text-indigo-700 border-0 text-sm font-bold px-3">
                {job.matchScore}%
              </Badge>
            ) : null}
          </div>
        </CardHeader>
        <CardContent>
          {job.matchScore != null ? (
            <div className="space-y-2">
              <div className="h-2 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full rounded-full bg-indigo-500 transition-all"
                  style={{ width: `${job.matchScore}%` }}
                />
              </div>
              <p className="text-xs text-muted-foreground">Based on your uploaded resume skills vs job requirements.</p>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                No match score yet. Upload a resume and run analysis.
              </p>
              <Button variant="outline" size="sm" disabled className="gap-2">
                <Lock className="w-3.5 h-3.5" />
                Generate Match
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Missing Skills */}
      {job.extractedRequirements && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Extracted Requirements</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground whitespace-pre-wrap">{job.extractedRequirements}</p>
          </CardContent>
        </Card>
      )}

      {/* Tailored Resume */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm flex items-center gap-2">
              <FileText className="w-4 h-4 text-emerald-600" />
              Tailored Resume
            </CardTitle>
            <span className="text-xs text-muted-foreground">
              {tailoredResumes?.length ?? 0} version{tailoredResumes?.length !== 1 ? "s" : ""}
            </span>
          </div>
        </CardHeader>
        <CardContent>
          {tailoredResumes && tailoredResumes.length > 0 ? (
            <div className="space-y-2">
              {tailoredResumes.map((tr) => (
                <div key={tr.id} className="text-xs text-muted-foreground bg-muted/50 rounded p-3 line-clamp-2">
                  {tr.content}
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">No tailored resume generated yet.</p>
              <Button variant="outline" size="sm" disabled className="gap-2">
                <Sparkles className="w-3.5 h-3.5" />
                Generate
                <span className="ml-1 text-xs text-muted-foreground">(coming soon)</span>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Cover Letter */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm flex items-center gap-2">
              <Mail className="w-4 h-4 text-blue-600" />
              Cover Letter
            </CardTitle>
            <span className="text-xs text-muted-foreground">
              {coverLetters?.length ?? 0} version{coverLetters?.length !== 1 ? "s" : ""}
            </span>
          </div>
        </CardHeader>
        <CardContent>
          {coverLetters && coverLetters.length > 0 ? (
            <div className="space-y-2">
              {coverLetters.map((cl) => (
                <div key={cl.id} className="text-xs text-muted-foreground bg-muted/50 rounded p-3 line-clamp-2">
                  {cl.content}
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">No cover letter generated yet.</p>
              <Button variant="outline" size="sm" disabled className="gap-2">
                <Sparkles className="w-3.5 h-3.5" />
                Generate
                <span className="ml-1 text-xs text-muted-foreground">(coming soon)</span>
              </Button>
            </div>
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
