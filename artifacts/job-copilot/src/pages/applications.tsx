import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListApplications,
  useCreateApplication,
  useUpdateApplication,
  useDeleteApplication,
  useListJobs,
  getListApplicationsQueryKey,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Send, Plus, Trash2, Building2, StickyNote, Pencil, Check, X } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";

const STATUS_LABELS: Record<string, string> = {
  saved: "Saved",
  applied: "Applied",
  interview: "Interview",
  offer: "Offer",
  rejected: "Rejected",
};

const STATUS_COLORS: Record<string, string> = {
  saved: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
  applied: "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900 dark:text-blue-300 dark:border-blue-700",
  interview: "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900 dark:text-amber-300 dark:border-amber-700",
  offer: "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900 dark:text-emerald-300 dark:border-emerald-700",
  rejected: "bg-red-100 text-red-700 border-red-200 dark:bg-red-900 dark:text-red-300 dark:border-red-700",
};

const STATUS_FILTERS = ["all", "saved", "applied", "interview", "offer", "rejected"] as const;
type StatusFilter = typeof STATUS_FILTERS[number];

const addApplicationSchema = z.object({
  jobId: z.string().min(1, "Select a job"),
  status: z.enum(["saved", "applied", "interview", "offer", "rejected"]),
  notes: z.string().optional(),
  appliedDate: z.string().optional(),
});

type AddApplicationValues = z.infer<typeof addApplicationSchema>;

function InlineNotesEditor({
  appId,
  currentNotes,
  onSave,
}: {
  appId: number;
  currentNotes: string | null | undefined;
  onSave: (id: number, notes: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(currentNotes ?? "");

  const handleSave = () => {
    onSave(appId, value);
    setEditing(false);
  };

  if (editing) {
    return (
      <div className="flex items-center gap-1 mt-1">
        <Input
          className="h-6 text-xs py-0 px-1.5 flex-1"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          autoFocus
          onKeyDown={(e) => {
            if (e.key === "Enter") handleSave();
            if (e.key === "Escape") setEditing(false);
          }}
        />
        <Button variant="ghost" size="icon" className="h-5 w-5" onClick={handleSave}>
          <Check className="w-3 h-3 text-emerald-600" />
        </Button>
        <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => setEditing(false)}>
          <X className="w-3 h-3 text-muted-foreground" />
        </Button>
      </div>
    );
  }

  return (
    <div
      className="flex items-center gap-1 mt-1 cursor-pointer group/notes"
      onClick={() => { setValue(currentNotes ?? ""); setEditing(true); }}
    >
      {currentNotes ? (
        <p className="text-xs text-muted-foreground line-clamp-1 italic group-hover/notes:text-foreground transition-colors">{currentNotes}</p>
      ) : (
        <p className="text-xs text-muted-foreground/50 italic group-hover/notes:text-muted-foreground transition-colors">Add notes...</p>
      )}
      <Pencil className="w-2.5 h-2.5 text-muted-foreground/40 group-hover/notes:text-muted-foreground transition-colors flex-shrink-0" />
    </div>
  );
}

export default function ApplicationsPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const { data: applications, isLoading } = useListApplications({
    query: { queryKey: getListApplicationsQueryKey() },
  });
  const { data: jobs } = useListJobs();
  const createApplication = useCreateApplication();
  const updateApplication = useUpdateApplication();
  const deleteApplication = useDeleteApplication();

  const form = useForm<AddApplicationValues>({
    resolver: zodResolver(addApplicationSchema),
    defaultValues: { jobId: "", status: "saved", notes: "", appliedDate: "" },
  });

  const onSubmit = (values: AddApplicationValues) => {
    createApplication.mutate(
      {
        data: {
          jobId: parseInt(values.jobId, 10),
          status: values.status,
          notes: values.notes || undefined,
          appliedDate: values.appliedDate || undefined,
        },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListApplicationsQueryKey() });
          setOpen(false);
          form.reset();
          toast({ title: "Application tracked", description: "Added to your tracker." });
        },
        onError: () => {
          toast({ title: "Error", description: "Failed to save application.", variant: "destructive" });
        },
      },
    );
  };

  const handleStatusChange = (id: number, status: string) => {
    updateApplication.mutate(
      { id, data: { status: status as "saved" | "applied" | "interview" | "offer" | "rejected" } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListApplicationsQueryKey() });
        },
        onError: () => {
          toast({ title: "Error", description: "Failed to update status.", variant: "destructive" });
        },
      },
    );
  };

  const handleNotesUpdate = (id: number, notes: string) => {
    updateApplication.mutate(
      { id, data: { notes } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListApplicationsQueryKey() });
        },
        onError: () => {
          toast({ title: "Error", description: "Failed to save notes.", variant: "destructive" });
        },
      },
    );
  };

  const handleDelete = (id: number) => {
    if (confirm("Remove this application from your tracker?")) {
      deleteApplication.mutate(
        { id },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListApplicationsQueryKey() });
            toast({ title: "Removed", description: "Application removed from tracker." });
          },
          onError: () => {
            toast({ title: "Error", description: "Failed to remove application.", variant: "destructive" });
          },
        },
      );
    }
  };

  const filtered = statusFilter === "all"
    ? (applications ?? [])
    : (applications ?? []).filter((a) => a.status === statusFilter);

  const counts = (applications ?? []).reduce(
    (acc, a) => { acc[a.status] = (acc[a.status] ?? 0) + 1; return acc; },
    {} as Record<string, number>,
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Applications</h1>
          <p className="text-muted-foreground mt-1">Track every application in one place.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2" data-testid="btn-add-application">
              <Plus className="w-4 h-4" />
              Add Application
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Track an Application</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="jobId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Job</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-job">
                            <SelectValue placeholder="Select a job..." />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {(jobs ?? []).length === 0 ? (
                            <div className="px-3 py-4 text-center">
                              <p className="text-sm text-muted-foreground">No jobs saved yet.</p>
                              <Link href="/jobs">
                                <Button variant="link" size="sm" className="mt-1 text-xs">Add a job first</Button>
                              </Link>
                            </div>
                          ) : (
                            (jobs ?? []).map((job) => (
                              <SelectItem key={job.id} value={String(job.id)}>
                                {job.title} — {job.company}
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Status</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-status">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {Object.entries(STATUS_LABELS).map(([value, label]) => (
                            <SelectItem key={value} value={value}>{label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="appliedDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Applied Date (optional)</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notes (optional)</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Any notes about this application..."
                          className="resize-none"
                          rows={3}
                          data-testid="textarea-notes"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createApplication.isPending} data-testid="btn-submit-application">
                    {createApplication.isPending ? "Saving..." : "Save"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Status Filter Tabs */}
      {!isLoading && (applications?.length ?? 0) > 0 && (
        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map((s) => {
            const count = s === "all" ? (applications?.length ?? 0) : (counts[s] ?? 0);
            const isActive = statusFilter === s;
            return (
              <Button
                key={s}
                variant={isActive ? "default" : "outline"}
                size="sm"
                className={`text-xs capitalize gap-1.5 ${!isActive && s !== "all" ? STATUS_COLORS[s] + " border" : ""}`}
                onClick={() => setStatusFilter(s)}
              >
                {s === "all" ? "All" : STATUS_LABELS[s]}
                <span className={`text-xs rounded-full px-1 ${isActive ? "bg-primary-foreground/20 text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                  {count}
                </span>
              </Button>
            );
          })}
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
        </div>
      ) : !applications || applications.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center border border-dashed rounded-xl bg-muted/20">
          <Send className="w-12 h-12 text-muted-foreground mb-4 opacity-50" />
          <h3 className="text-lg font-medium">No applications tracked</h3>
          <p className="text-sm text-muted-foreground mt-2 max-w-sm">
            Add jobs you have applied to and track their status as they progress.
          </p>
          <Button className="mt-6 gap-2" onClick={() => setOpen(true)}>
            <Plus className="w-4 h-4" /> Add Application
          </Button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center border border-dashed rounded-xl bg-muted/20">
          <StickyNote className="w-10 h-10 text-muted-foreground mb-3 opacity-50" />
          <h3 className="text-base font-medium">No {STATUS_LABELS[statusFilter]} applications</h3>
          <p className="text-sm text-muted-foreground mt-1">Try a different filter.</p>
        </div>
      ) : (
        <div className="rounded-xl border border-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px]">
              <thead>
                <tr className="border-b border-border bg-muted/40">
                  <th className="text-left text-xs font-medium text-muted-foreground px-4 py-3">Job</th>
                  <th className="text-left text-xs font-medium text-muted-foreground px-4 py-3">Applied</th>
                  <th className="text-left text-xs font-medium text-muted-foreground px-4 py-3">Status</th>
                  <th className="w-10 px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((app) => (
                  <tr
                    key={app.id}
                    className="bg-card hover:bg-muted/30 transition-colors"
                    data-testid={`row-application-${app.id}`}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="min-w-0">
                          <Link href={`/jobs/${app.jobId}`}>
                            <div className="font-medium text-sm truncate hover:text-primary transition-colors cursor-pointer">
                              {app.job?.title ?? `Job #${app.jobId}`}
                            </div>
                          </Link>
                          <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
                            <Building2 className="w-3 h-3 flex-shrink-0" />
                            <span className="truncate">{app.job?.company ?? "—"}</span>
                          </div>
                          <InlineNotesEditor
                            appId={app.id}
                            currentNotes={app.notes}
                            onSave={handleNotesUpdate}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                      {app.appliedDate
                        ? format(new Date(app.appliedDate), "MMM d, yyyy")
                        : <span className="text-muted-foreground/50">—</span>}
                    </td>
                    <td className="px-4 py-3">
                      <Select
                        value={app.status}
                        onValueChange={(val) => handleStatusChange(app.id, val)}
                      >
                        <SelectTrigger
                          className={`w-32 h-7 text-xs border font-medium rounded-full px-3 ${STATUS_COLORS[app.status]}`}
                          data-testid={`select-status-${app.id}`}
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.entries(STATUS_LABELS).map(([value, label]) => (
                            <SelectItem key={value} value={value} className="text-sm">
                              <Badge className={`text-xs font-medium ${STATUS_COLORS[value]} border`}>
                                {label}
                              </Badge>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </td>
                    <td className="px-4 py-3">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:text-destructive"
                        onClick={() => handleDelete(app.id)}
                        data-testid={`btn-delete-application-${app.id}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
