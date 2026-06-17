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
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Send, Plus, Trash2, Building2 } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

const STATUS_LABELS: Record<string, string> = {
  saved: "Saved",
  applied: "Applied",
  interview: "Interview",
  offer: "Offer",
  rejected: "Rejected",
};

const STATUS_COLORS: Record<string, string> = {
  saved: "bg-slate-100 text-slate-700 border-slate-200",
  applied: "bg-blue-100 text-blue-700 border-blue-200",
  interview: "bg-amber-100 text-amber-700 border-amber-200",
  offer: "bg-emerald-100 text-emerald-700 border-emerald-200",
  rejected: "bg-red-100 text-red-700 border-red-200",
};

const addApplicationSchema = z.object({
  jobId: z.string().min(1, "Select a job"),
  status: z.enum(["saved", "applied", "interview", "offer", "rejected"]),
  notes: z.string().optional(),
});

type AddApplicationValues = z.infer<typeof addApplicationSchema>;

export default function ApplicationsPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);

  const { data: applications, isLoading } = useListApplications({
    query: { queryKey: getListApplicationsQueryKey() },
  });
  const { data: jobs } = useListJobs();
  const createApplication = useCreateApplication();
  const updateApplication = useUpdateApplication();
  const deleteApplication = useDeleteApplication();

  const form = useForm<AddApplicationValues>({
    resolver: zodResolver(addApplicationSchema),
    defaultValues: { jobId: "", status: "saved", notes: "" },
  });

  const onSubmit = (values: AddApplicationValues) => {
    createApplication.mutate(
      {
        data: {
          jobId: parseInt(values.jobId, 10),
          status: values.status,
          notes: values.notes || undefined,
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
      },
    );
  };

  const handleDelete = (id: number) => {
    if (confirm("Remove this application?")) {
      deleteApplication.mutate(
        { id },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListApplicationsQueryKey() });
          },
        },
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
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
                          {(jobs ?? []).map((job) => (
                            <SelectItem key={job.id} value={String(job.id)}>
                              {job.title} — {job.company}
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
        </div>
      ) : (
        <div className="rounded-xl border border-border overflow-hidden">
          <div className="divide-y divide-border">
            {applications.map((app) => (
              <div
                key={app.id}
                className="flex items-center gap-4 px-4 py-4 bg-card hover:bg-muted/30 transition-colors"
                data-testid={`row-application-${app.id}`}
              >
                {/* Job Info */}
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm truncate">
                    {app.job?.title ?? `Job #${app.jobId}`}
                  </div>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
                    <Building2 className="w-3 h-3 flex-shrink-0" />
                    <span className="truncate">{app.job?.company ?? "—"}</span>
                    {app.appliedDate && (
                      <>
                        <span>&bull;</span>
                        <span>{format(new Date(app.appliedDate), "MMM d")}</span>
                      </>
                    )}
                  </div>
                  {app.notes && (
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-1 italic">{app.notes}</p>
                  )}
                </div>

                {/* Status Selector */}
                <Select
                  value={app.status}
                  onValueChange={(val) => handleStatusChange(app.id, val)}
                >
                  <SelectTrigger
                    className={`w-36 h-8 text-xs border font-medium rounded-full px-3 ${STATUS_COLORS[app.status]}`}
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

                {/* Delete */}
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-muted-foreground hover:text-destructive flex-shrink-0"
                  onClick={() => handleDelete(app.id)}
                  data-testid={`btn-delete-application-${app.id}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
