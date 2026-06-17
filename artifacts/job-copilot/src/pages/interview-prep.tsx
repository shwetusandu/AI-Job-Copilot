import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListInterviewPreps,
  useListJobs,
  useGetJob,
  getListInterviewPrepsQueryKey,
  getGetJobQueryKey,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { MessageSquare, Plus, ChevronDown, ChevronUp, Sparkles, Building2, Calendar } from "lucide-react";
import { format } from "date-fns";

function PrepSessionCard({ prep }: { prep: { id: number; jobId: number; content: string; createdAt: string } }) {
  const [expanded, setExpanded] = useState(false);

  const { data: job } = useGetJob(prep.jobId, {
    query: { enabled: !!prep.jobId, queryKey: getGetJobQueryKey(prep.jobId) },
  });

  return (
    <Card data-testid={`card-interview-prep-${prep.id}`}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-base">{job?.title ?? `Job #${prep.jobId}`}</CardTitle>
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
            </CardDescription>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setExpanded((v) => !v)}
            className="text-xs gap-1"
            data-testid={`btn-expand-prep-${prep.id}`}
          >
            {expanded ? (
              <>Collapse <ChevronUp className="w-3.5 h-3.5" /></>
            ) : (
              <>View <ChevronDown className="w-3.5 h-3.5" /></>
            )}
          </Button>
        </div>
      </CardHeader>
      {!expanded && (
        <CardContent className="pt-0">
          <p className="text-xs text-muted-foreground line-clamp-2">{prep.content}</p>
        </CardContent>
      )}
      {expanded && (
        <CardContent className="pt-0">
          <div className="bg-muted/40 rounded-lg p-4">
            <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">{prep.content}</p>
          </div>
        </CardContent>
      )}
    </Card>
  );
}

export default function InterviewPrepPage() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [selectedJobId, setSelectedJobId] = useState<string>("");

  const { data: preps, isLoading } = useListInterviewPreps({
    query: { queryKey: getListInterviewPrepsQueryKey() },
  });
  const { data: jobs } = useListJobs();

  const handleGenerate = () => {
    // AI generation coming in Task 2 — this is a placeholder
    setOpen(false);
    setSelectedJobId("");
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
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Start Interview Prep</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="space-y-2">
                <Label>Select a Job</Label>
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

              <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
                <div className="flex items-start gap-3">
                  <Sparkles className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-amber-900">AI generation coming soon</p>
                    <p className="text-xs text-amber-700 mt-1">
                      In the next update, the AI will analyze the job description and your resume to generate
                      likely interview questions, ideal answers, and company research notes.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={handleGenerate}
                  disabled={!selectedJobId}
                  className="gap-2"
                  data-testid="btn-generate-prep"
                >
                  <Sparkles className="w-4 h-4" />
                  Generate Prep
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
            Create a prep session for any saved job and get AI-generated questions, answers, and research notes.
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
