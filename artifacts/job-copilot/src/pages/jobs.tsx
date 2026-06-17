import { useState, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import {
  useListJobs,
  useCreateJob,
  useDeleteJob,
  useExtractJobFromUrl,
  getListJobsQueryKey,
} from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Briefcase,
  Plus,
  Trash2,
  ChevronRight,
  Building2,
  Calendar,
  Link2,
  Search,
  X,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

const addJobSchema = z.object({
  title: z.string().min(1, "Title is required"),
  company: z.string().min(1, "Company is required"),
  jdText: z.string().min(10, "Job description must be at least 10 characters"),
});

type AddJobValues = z.infer<typeof addJobSchema>;

export default function JobsPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"manual" | "url">("manual");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"newest" | "best-match" | "company">("newest");
  const [urlInput, setUrlInput] = useState("");
  const [urlError, setUrlError] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const { data: jobs, isLoading } = useListJobs({ query: { queryKey: getListJobsQueryKey() } });
  const createJob = useCreateJob();
  const deleteJob = useDeleteJob();
  const extractJobFromUrl = useExtractJobFromUrl();

  const form = useForm<AddJobValues>({
    resolver: zodResolver(addJobSchema),
    defaultValues: { title: "", company: "", jdText: "" },
  });

  const handleOpenChange = (v: boolean) => {
    setOpen(v);
    if (!v) {
      form.reset();
      setActiveTab("manual");
      setUrlInput("");
      setUrlError(null);
    }
  };

  const onSubmit = (values: AddJobValues) => {
    createJob.mutate(
      { data: values },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListJobsQueryKey() });
          handleOpenChange(false);
          toast({ title: "Job saved", description: "The job has been added to your list." });
        },
        onError: () => {
          toast({ title: "Error", description: "Failed to save job.", variant: "destructive" });
        },
      },
    );
  };

  const handleFetchUrl = () => {
    setUrlError(null);
    if (!urlInput.startsWith("http")) {
      setUrlError("Please enter a valid URL starting with http:// or https://");
      return;
    }
    extractJobFromUrl.mutate(
      { data: { url: urlInput } },
      {
        onSuccess: (result) => {
          form.setValue("title", result.title ?? "");
          form.setValue("company", result.company ?? "");
          form.setValue("jdText", result.jdText ?? "");
          setActiveTab("manual");
          toast({ title: "Job details extracted!", description: "Review and save when ready." });
        },
        onError: (err: unknown) => {
          const apiErr = err as { data?: { error?: string }; message?: string };
          const msg =
            apiErr?.data?.error ??
            apiErr?.message ??
            "Could not extract job details. The site may require login — try pasting manually.";
          setUrlError(msg);
        },
      },
    );
  };

  const handleDelete = (id: number, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (confirm("Delete this job?")) {
      deleteJob.mutate(
        { id },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListJobsQueryKey() });
          },
        },
      );
    }
  };

  const filteredJobs = [...(jobs ?? [])]
    .filter((job) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return job.title.toLowerCase().includes(q) || job.company.toLowerCase().includes(q);
    })
    .sort((a, b) => {
      if (sortBy === "best-match") {
        const sa = a.matchScore ?? -1;
        const sb = b.matchScore ?? -1;
        return sb - sa;
      }
      if (sortBy === "company") {
        return a.company.localeCompare(b.company);
      }
      // newest (default)
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  const hasJobs = jobs && jobs.length > 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Jobs</h1>
          <p className="text-muted-foreground mt-1">Track and analyze job descriptions.</p>
        </div>
        <Dialog open={open} onOpenChange={handleOpenChange}>
          <DialogTrigger asChild>
            <Button className="gap-2" data-testid="btn-add-job">
              <Plus className="w-4 h-4" />
              Add Job
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Add a Job</DialogTitle>
            </DialogHeader>
            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "manual" | "url")}>
              <TabsList className="w-full mb-4">
                <TabsTrigger value="manual" className="flex-1 gap-2">
                  <Briefcase className="w-3.5 h-3.5" />
                  Paste Manually
                </TabsTrigger>
                <TabsTrigger value="url" className="flex-1 gap-2">
                  <Link2 className="w-3.5 h-3.5" />
                  Import from URL
                </TabsTrigger>
              </TabsList>

              {/* ── Manual Tab ── */}
              <TabsContent value="manual">
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="title"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Job Title</FormLabel>
                          <FormControl>
                            <Input placeholder="Software Engineer" data-testid="input-job-title" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="company"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Company</FormLabel>
                          <FormControl>
                            <Input placeholder="Acme Corp" data-testid="input-job-company" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="jdText"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Job Description</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Paste the full job description here..."
                              className="min-h-[160px] resize-none"
                              data-testid="textarea-job-description"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="flex justify-end gap-2 pt-2">
                      <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
                        Cancel
                      </Button>
                      <Button type="submit" disabled={createJob.isPending} data-testid="btn-submit-job">
                        {createJob.isPending ? "Saving..." : "Save Job"}
                      </Button>
                    </div>
                  </form>
                </Form>
              </TabsContent>

              {/* ── URL Tab ── */}
              <TabsContent value="url">
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Paste a job posting URL and AI will extract the title, company, and description for you.
                  </p>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Job Posting URL</label>
                    <div className="flex gap-2">
                      <Input
                        placeholder="https://jobs.example.com/software-engineer"
                        value={urlInput}
                        onChange={(e) => { setUrlInput(e.target.value); setUrlError(null); }}
                        onKeyDown={(e) => e.key === "Enter" && handleFetchUrl()}
                        data-testid="input-job-url"
                        className="flex-1"
                      />
                      <Button
                        onClick={handleFetchUrl}
                        disabled={!urlInput || extractJobFromUrl.isPending}
                        className="gap-2 shrink-0"
                        data-testid="btn-fetch-url"
                      >
                        {extractJobFromUrl.isPending ? (
                          <><Loader2 className="w-4 h-4 animate-spin" /> Fetching…</>
                        ) : (
                          "Fetch Job"
                        )}
                      </Button>
                    </div>
                  </div>

                  {urlError && (
                    <div className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 p-3">
                      <AlertCircle className="w-4 h-4 text-destructive flex-shrink-0 mt-0.5" />
                      <p className="text-xs text-destructive">{urlError}</p>
                    </div>
                  )}

                  <div className="rounded-lg border border-muted bg-muted/30 p-3">
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      <strong>Works best with:</strong> public job boards (Greenhouse, Lever, Workday, Indeed, company career pages).{" "}
                      <strong>May not work with:</strong> LinkedIn, sites requiring login, or heavy JS-rendered pages.
                      In those cases, copy and paste the description manually.
                    </p>
                  </div>

                  <div className="flex justify-end">
                    <Button variant="outline" onClick={() => handleOpenChange(false)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </DialogContent>
        </Dialog>
      </div>

      {/* ── Search Bar + Sort ── */}
      {hasJobs && (
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative flex-1 min-w-48 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            <Input
              ref={searchRef}
              placeholder="Search by title or company…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-9"
              data-testid="input-job-search"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <Select value={sortBy} onValueChange={(v) => setSortBy(v as typeof sortBy)}>
            <SelectTrigger className="w-40 h-9 text-sm" data-testid="select-job-sort">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest first</SelectItem>
              <SelectItem value="best-match">Best match</SelectItem>
              <SelectItem value="company">Company A–Z</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}

      {/* ── Job Grid ── */}
      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-52 rounded-xl" />
          ))}
        </div>
      ) : !hasJobs ? (
        <div className="flex flex-col items-center justify-center py-24 text-center border border-dashed rounded-xl bg-muted/20">
          <Briefcase className="w-12 h-12 text-muted-foreground mb-4 opacity-50" />
          <h3 className="text-lg font-medium">No jobs saved yet</h3>
          <p className="text-sm text-muted-foreground mt-2 max-w-sm">
            Paste a job description to analyze fit, generate tailored resumes, and cover letters.
          </p>
        </div>
      ) : filteredJobs.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center border border-dashed rounded-xl bg-muted/20">
          <Search className="w-10 h-10 text-muted-foreground mb-3 opacity-40" />
          <h3 className="text-base font-medium">No results for "{searchQuery}"</h3>
          <p className="text-sm text-muted-foreground mt-1">Try a different title or company name.</p>
          <Button variant="outline" size="sm" className="mt-4" onClick={() => setSearchQuery("")}>
            Clear search
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredJobs.map((job) => (
            <Link key={job.id} href={`/jobs/${job.id}`}>
              <Card
                className="flex flex-col h-full cursor-pointer hover:shadow-md transition-shadow group"
                data-testid={`card-job-${job.id}`}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <CardTitle className="text-base truncate" title={job.title}>
                        {searchQuery ? (
                          <HighlightMatch text={job.title} query={searchQuery} />
                        ) : (
                          job.title
                        )}
                      </CardTitle>
                      <CardDescription className="flex items-center gap-1 mt-0.5 text-xs">
                        <Building2 className="w-3 h-3 flex-shrink-0" />
                        {searchQuery ? (
                          <HighlightMatch text={job.company} query={searchQuery} />
                        ) : (
                          job.company
                        )}
                      </CardDescription>
                    </div>
                    {job.matchScore != null && (
                      <span className="text-xs font-bold bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full flex-shrink-0">
                        {job.matchScore}%
                      </span>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="flex-1 pb-4">
                  <p className="text-xs text-muted-foreground line-clamp-4">{job.jdText}</p>
                </CardContent>
                <CardFooter className="pt-0 border-t border-border flex items-center justify-between">
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {format(new Date(job.createdAt), "MMM d, yyyy")}
                  </span>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground hover:text-destructive"
                      onClick={(e) => handleDelete(job.id, e)}
                      data-testid={`btn-delete-job-${job.id}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                    <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors" />
                  </div>
                </CardFooter>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function HighlightMatch({ text, query }: { text: string; query: string }) {
  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="bg-yellow-200 text-yellow-900 rounded-sm px-0.5">{text.slice(idx, idx + query.length)}</mark>
      {text.slice(idx + query.length)}
    </>
  );
}
