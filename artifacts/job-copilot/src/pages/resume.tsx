import { useListResumes, useDeleteResume, getListResumesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { FileText, Upload, Trash2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function ResumePage() {
  const queryClient = useQueryClient();
  const { data: resumes, isLoading } = useListResumes({ query: { queryKey: getListResumesQueryKey() } });
  const deleteResume = useDeleteResume();

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this resume?")) {
      deleteResume.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListResumesQueryKey() });
        }
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Resumes</h1>
          <p className="text-muted-foreground mt-1">Manage your base resumes for tailoring.</p>
        </div>
        <Dialog>
          <DialogTrigger asChild>
            <Button className="gap-2" data-testid="btn-upload-resume">
              <Upload className="w-4 h-4" />
              Upload Resume
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Upload Resume</DialogTitle>
              <DialogDescription>
                Upload your latest resume in PDF or Word format. AI parsing coming soon.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="resume-file">File</Label>
                <Input id="resume-file" type="file" />
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="button" disabled>Upload</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-48 rounded-xl" />)}
        </div>
      ) : !resumes || resumes.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center border border-dashed rounded-xl bg-muted/20">
          <FileText className="w-12 h-12 text-muted-foreground mb-4 opacity-50" />
          <h3 className="text-lg font-medium">No resumes uploaded</h3>
          <p className="text-sm text-muted-foreground mt-2 max-w-sm">
            Upload your base resume to start matching against jobs and generating tailored applications.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {resumes.map(resume => (
            <Card key={resume.id} className="flex flex-col">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-primary/10 rounded-md">
                      <FileText className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <CardTitle className="text-base truncate max-w-[200px]" title={resume.filename}>
                        {resume.filename}
                      </CardTitle>
                      <CardDescription className="text-xs mt-0.5">
                        Uploaded {format(new Date(resume.uploadedAt), 'MMM d, yyyy')}
                      </CardDescription>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex-1 pb-4">
                <div className="text-xs text-muted-foreground bg-muted/50 rounded-md p-3 h-full overflow-hidden relative">
                  {resume.parsedSkills ? (
                    <div className="line-clamp-4">{resume.parsedSkills}</div>
                  ) : (
                    <div className="flex items-center justify-center h-full italic opacity-70">
                      Processing skills...
                    </div>
                  )}
                  <div className="absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-muted/50 to-transparent pointer-events-none" />
                </div>
              </CardContent>
              <CardFooter className="pt-0 border-t border-border mt-auto flex justify-between">
                <Button variant="ghost" size="sm" className="text-xs text-muted-foreground hover:text-destructive" onClick={() => handleDelete(resume.id)} data-testid={`btn-delete-resume-${resume.id}`}>
                  <Trash2 className="w-3.5 h-3.5 mr-1" />
                  Delete
                </Button>
                <Button variant="outline" size="sm" className="text-xs" disabled>
                  View Details
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}