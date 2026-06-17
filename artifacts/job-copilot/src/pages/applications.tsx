import { useState, useEffect } from "react";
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
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Send, Plus, Trash2, Building2, StickyNote, ChevronRight, X, Target, AlertCircle, FileText, Mail, Briefcase, ListOrdered, ExternalLink } from "lucide-react";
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

const editApplicationSchema = z.object({
  status: z.enum(["saved", "applied", "interview", "offer", "rejected"]),
  appliedDate: z.string().optional(),
  notes: z.string().optional(),
});
type EditApplicationValues = z.infer<typeof editApplicationSchema>;

type ApplicationRow = {
  id: number;
  jobId: number;
  status: string;
  notes?: string | null;
  appliedDate?: string | null;
  job?: { title?: string; company?: string } | null;
};

function EditPanel({
  app,
  onClose,
}: {
  app: ApplicationRow;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const updateApplication = useUpdateApplication();
  const deleteApplication = useDeleteApplication();

  const form = useForm<EditApplicationValues>({
    resolver: zodResolver(editApplicationSchema),
    defaultValues: {
      status: app.status as EditApplicationValues["status"],
      appliedDate: app.appliedDate ?? "",
      notes: app.notes ?? "",
    },
  });

  const onSubmit = (values: EditApplicationValues) => {
    const payload = {
      status: values.status,
      appliedDate: values.appliedDate ?? "",
      notes: values.notes ?? "",
    };
    updateApplication.mutate(
      { id: app.id, data: payload },
      {
        onMutate: async () => {
          await queryClient.cancelQueries({ queryKey: getListApplicationsQueryKey() });
          const previous = queryClient.getQueryData(getListApplicationsQueryKey());
          queryClient.setQueryData(getListApplicationsQueryKey(), (old: ApplicationRow[] | undefined) =>
            old ? old.map((a) => (a.id === app.id ? { ...a, ...payload } : a)) : old,
          );
          return { previous };
        },
        onSuccess: (updatedApp) => {
          queryClient.setQueryData(getListApplicationsQueryKey(), (old: ApplicationRow[] | undefined) =>
            old ? old.map((a) => (a.id === app.id ? { ...a, ...updatedApp } : a)) : old,
          );
          onClose();
          toast({ title: "Saved", description: "Application updated." });
        },
        onError: (_err, _vars, context) => {
          if (context?.previous) {
            queryClient.setQueryData(getListApplicationsQueryKey(), context.previous);
          }
          toast({ title: "Error", description: "Failed to save changes.", variant: "destructive" });
        },
        onSettled: () => {
          queryClient.invalidateQueries({ queryKey: getListApplicationsQueryKey() });
        },
      },
    );
  };

  const handleDelete = () => {
    if (confirm("Remove this application from your tracker?")) {
      deleteApplication.mutate(
        { id: app.id },
        {
          onMutate: async () => {
            await queryClient.cancelQueries({ queryKey: getListApplicationsQueryKey() });
            const previous = queryClient.getQueryData(getListApplicationsQueryKey());
            queryClient.setQueryData(getListApplicationsQueryKey(), (old: ApplicationRow[] | undefined) =>
              old ? old.filter((a) => a.id !== app.id) : old,
            );
            return { previous };
          },
          onSuccess: () => {
            onClose();
            toast({ title: "Removed", description: "Application removed from tracker." });
          },
          onError: (_err, _vars, context) => {
            if (context?.previous) {
              queryClient.setQueryData(getListApplicationsQueryKey(), context.previous);
            }
            toast({ title: "Error", description: "Failed to remove application.", variant: "destructive" });
          },
          onSettled: () => {
            queryClient.invalidateQueries({ queryKey: getListApplicationsQueryKey() });
          },
        },
      );
    }
  };

  return (
    <div className="flex flex-col h-full">
      <SheetHeader className="pb-4">
        <SheetTitle className="pr-6 leading-snug">
          {app.job?.title ?? `Job #${app.jobId}`}
        </SheetTitle>
        {app.job?.company && (
          <p className="text-sm text-muted-foreground flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5" />
            {app.job.company}
          </p>
        )}
      </SheetHeader>

      <Separator className="mb-5" />

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-5 flex-1">
          <FormField
            control={form.control}
            name="status"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Status</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger data-testid="edit-select-status">
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {Object.entries(STATUS_LABELS).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        <Badge className={`text-xs font-medium ${STATUS_COLORS[value]} border`}>
                          {label}
                        </Badge>
                      </SelectItem>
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
                <FormLabel>Applied Date</FormLabel>
                <div className="flex items-center gap-2">
                  <FormControl>
                    <Input type="date" {...field} data-testid="edit-applied-date" />
                  </FormControl>
                  {field.value && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-foreground flex-shrink-0"
                      onClick={() => field.onChange("")}
                      data-testid="edit-clear-date"
                      title="Clear date"
                    >
                      <X className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="notes"
            render={({ field }) => (
              <FormItem className="flex-1">
                <FormLabel>Notes</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Interview prep notes, contact names, follow-up reminders..."
                    className="resize-none min-h-[140px]"
                    rows={6}
                    data-testid="edit-notes"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="flex items-center justify-between pt-2 mt-auto">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-destructive hover:text-destructive hover:bg-destructive/10 gap-2"
              onClick={handleDelete}
              disabled={deleteApplication.isPending}
              data-testid="edit-btn-delete"
            >
              <Trash2 className="w-4 h-4" />
              Delete
            </Button>
            <div className="flex gap-2">
              <Button type="button" variant="outline" size="sm" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={updateApplication.isPending} data-testid="edit-btn-save">
                {updateApplication.isPending ? "Saving..." : "Save changes"}
              </Button>
            </div>
          </div>
        </form>
      </Form>

      <Separator className="my-5" />

      {/* Job Analysis Navigation */}
      <div>
        <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-3 px-1">
          Job Analysis
        </p>
        <div className="space-y-0.5">
          {[
            { label: "Resume Match Score", icon: Target, anchor: "match-score" },
            { label: "Gap Analysis", icon: AlertCircle, anchor: "gap-analysis" },
            { label: "Extracted Requirements", icon: ListOrdered, anchor: "extracted-requirements" },
            { label: "Tailored Resume", icon: FileText, anchor: "tailored-resume" },
            { label: "Cover Letter", icon: Mail, anchor: "cover-letter" },
            { label: "Full Job Description", icon: Briefcase, anchor: "full-jd" },
          ].map(({ label, icon: Icon, anchor }) => (
            <Link key={anchor} href={`/jobs/${app.jobId}#${anchor}`} onClick={onClose}>
              <div className="flex items-center justify-between px-2 py-2 rounded-md text-xs text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer group">
                <div className="flex items-center gap-2">
                  <Icon className="w-3.5 h-3.5 flex-shrink-0" />
                  {label}
                </div>
                <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-60 transition-opacity" />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function ApplicationsPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [addOpen, setAddOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [editApp, setEditApp] = useState<ApplicationRow | null>(null);

  const { data: applications, isLoading } = useListApplications({
    query: { queryKey: getListApplicationsQueryKey() },
  });
  const { data: jobs } = useListJobs();
  const createApplication = useCreateApplication();

  const addForm = useForm<AddApplicationValues>({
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
          setAddOpen(false);
          addForm.reset();
          toast({ title: "Application tracked", description: "Added to your tracker." });
        },
        onError: () => {
          toast({ title: "Error", description: "Failed to save application.", variant: "destructive" });
        },
      },
    );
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
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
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
            <Form {...addForm}>
              <form onSubmit={addForm.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={addForm.control}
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
                  control={addForm.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Status</FormLabel>
                      <Select
                        onValueChange={(value) => {
                          field.onChange(value);
                          if (value === "applied" && !addForm.getValues("appliedDate")) {
                            addForm.setValue("appliedDate", format(new Date(), "yyyy-MM-dd"));
                          }
                        }}
                        value={field.value}
                      >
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
                  control={addForm.control}
                  name="appliedDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Applied Date (optional)</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} data-testid="applied-date" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={addForm.control}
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
                  <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>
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
          <Button className="mt-6 gap-2" onClick={() => setAddOpen(true)}>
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
                  <th className="w-8 px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((app) => (
                  <tr
                    key={app.id}
                    className="bg-card hover:bg-muted/30 transition-colors cursor-pointer group"
                    onClick={() => setEditApp(app)}
                    data-testid={`row-application-${app.id}`}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="min-w-0 flex-1">
                          <Link
                            href={`/jobs/${app.jobId}`}
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="font-medium text-sm truncate hover:text-primary transition-colors">
                              {app.job?.title ?? `Job #${app.jobId}`}
                            </div>
                          </Link>
                          <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
                            <Building2 className="w-3 h-3 flex-shrink-0" />
                            <span className="truncate">{app.job?.company ?? "—"}</span>
                          </div>
                          {app.notes && (
                            <p className="text-xs text-muted-foreground mt-1 line-clamp-1 italic">
                              {app.notes}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                      {app.appliedDate
                        ? format(new Date(app.appliedDate), "MMM d, yyyy")
                        : <span className="text-muted-foreground/50">—</span>}
                    </td>
                    <td className="px-4 py-3">
                      <Badge className={`text-xs font-medium ${STATUS_COLORS[app.status]} border`}>
                        {STATUS_LABELS[app.status]}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <ChevronRight className="w-4 h-4 text-muted-foreground/40 group-hover:text-muted-foreground transition-colors" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Sheet open={!!editApp} onOpenChange={(open) => { if (!open) setEditApp(null); }}>
        <SheetContent className="w-full sm:max-w-md flex flex-col">
          {editApp && (
            <EditPanel
              key={editApp.id}
              app={editApp}
              onClose={() => setEditApp(null)}
            />
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
