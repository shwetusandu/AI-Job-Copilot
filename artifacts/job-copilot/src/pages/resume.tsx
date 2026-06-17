import { useState, useRef } from "react";
import {
  useListResumes,
  useDeleteResume,
  useUploadResumeFile,
  getListResumesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { FileText, Upload, Trash2, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

interface ParsedResume {
  skills?: string[];
  experience?: { company: string; role: string; duration: string; highlights?: string[] }[];
  education?: { institution: string; degree: string; year: string }[];
  certifications?: string[];
  summary?: string;
}

function ParsedSkillsView({ parsedSkills }: { parsedSkills: string | null }) {
  if (!parsedSkills) {
    return (
      <div className="flex items-center justify-center h-full italic opacity-70 text-xs text-muted-foreground py-3">
        Processing...
      </div>
    );
  }
  try {
    const parsed = JSON.parse(parsedSkills) as ParsedResume;
    const skills = parsed.skills ?? [];
    const experience = parsed.experience ?? [];
    const education = parsed.education ?? [];
    const certs = parsed.certifications ?? [];
    return (
      <div className="space-y-2 text-xs">
        {parsed.summary && (
          <p className="text-muted-foreground line-clamp-2 italic">{parsed.summary}</p>
        )}
        {skills.length > 0 && (
          <div>
            <p className="font-semibold text-foreground mb-1">Skills</p>
            <div className="flex flex-wrap gap-1">
              {skills.slice(0, 8).map((s, i) => (
                <span key={i} className="px-2 py-0.5 rounded bg-primary/10 text-primary font-medium">
                  {s}
                </span>
              ))}
              {skills.length > 8 && (
                <span className="text-muted-foreground self-center">+{skills.length - 8} more</span>
              )}
            </div>
          </div>
        )}
        {experience.length > 0 && (
          <div>
            <p className="font-semibold text-foreground mb-1">Experience</p>
            <ul className="space-y-0.5">
              {experience.slice(0, 3).map((exp, i) => (
                <li key={i} className="text-muted-foreground">
                  <span className="font-medium text-foreground">{exp.role}</span>
                  {exp.company && <> @ {exp.company}</>}
                  {exp.duration && <span className="text-muted-foreground/70"> · {exp.duration}</span>}
                </li>
              ))}
            </ul>
          </div>
        )}
        {education.length > 0 && (
          <div>
            <p className="font-semibold text-foreground mb-1">Education</p>
            <ul className="space-y-0.5">
              {education.map((edu, i) => (
                <li key={i} className="text-muted-foreground">
                  <span className="font-medium text-foreground">{edu.degree}</span>
                  {edu.institution && <> · {edu.institution}</>}
                  {edu.year && <span className="text-muted-foreground/70"> ({edu.year})</span>}
                </li>
              ))}
            </ul>
          </div>
        )}
        {certs.length > 0 && (
          <div>
            <p className="font-semibold text-foreground mb-1">Certifications</p>
            <div className="flex flex-wrap gap-1">
              {certs.map((c, i) => (
                <span key={i} className="px-2 py-0.5 rounded bg-amber-100 text-amber-700 font-medium">
                  {c}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  } catch {
    return <p className="text-xs text-muted-foreground line-clamp-4">{parsedSkills}</p>;
  }
}

export default function ResumePage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: resumes, isLoading } = useListResumes({ query: { queryKey: getListResumesQueryKey() } });
  const deleteResume = useDeleteResume();
  const uploadResume = useUploadResumeFile();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSelectedFile(e.target.files?.[0] ?? null);
  };

  const handleUpload = () => {
    if (!selectedFile) return;
    uploadResume.mutate(
      { data: { file: selectedFile } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListResumesQueryKey() });
          setOpen(false);
          setSelectedFile(null);
          if (fileInputRef.current) fileInputRef.current.value = "";
          toast({ title: "Resume uploaded", description: "AI has parsed your resume successfully." });
        },
        onError: (err: unknown) => {
          const msg =
            (err as { response?: { data?: { error?: string } } })?.response?.data?.error ??
            "Failed to upload. Please try again.";
          toast({ title: "Upload failed", description: msg, variant: "destructive" });
        },
      },
    );
  };

  const handleDelete = (id: number) => {
    if (confirm("Delete this resume?")) {
      deleteResume.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListResumesQueryKey() });
          toast({ title: "Resume deleted" });
        },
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
        <Dialog open={open} onOpenChange={setOpen}>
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
                Upload your resume in PDF or DOCX format. AI will extract skills, experience, education, and more.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="resume-file">File (PDF or DOCX, max 10MB)</Label>
                <div
                  className="border-2 border-dashed border-muted-foreground/30 rounded-lg p-8 text-center cursor-pointer hover:border-primary/50 hover:bg-muted/30 transition-colors"
                  onClick={() => fileInputRef.current?.click()}
                >
                  {selectedFile ? (
                    <div className="flex items-center justify-center gap-2 text-sm">
                      <CheckCircle2 className="w-5 h-5 text-green-500" />
                      <span className="font-medium">{selectedFile.name}</span>
                      <span className="text-muted-foreground">({(selectedFile.size / 1024).toFixed(0)} KB)</span>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <FileText className="w-10 h-10 mx-auto text-muted-foreground/50" />
                      <p className="text-sm font-medium">Click to select a file</p>
                      <p className="text-xs text-muted-foreground">PDF or DOCX</p>
                    </div>
                  )}
                </div>
                <input
                  ref={fileInputRef}
                  id="resume-file"
                  type="file"
                  accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  className="hidden"
                  onChange={handleFileChange}
                />
              </div>
              {uploadResume.isError && (
                <div className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 p-3">
                  <AlertCircle className="w-4 h-4 text-destructive flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-destructive">
                    {(uploadResume.error as { response?: { data?: { error?: string } } })?.response?.data?.error ??
                      "Upload failed. Please try again."}
                  </p>
                </div>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => { setOpen(false); setSelectedFile(null); }}>
                Cancel
              </Button>
              <Button
                type="button"
                disabled={!selectedFile || uploadResume.isPending}
                onClick={handleUpload}
                className="gap-2"
                data-testid="btn-submit-upload"
              >
                {uploadResume.isPending ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Parsing...</>
                ) : (
                  <><Upload className="w-4 h-4" /> Upload & Parse</>
                )}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-48 rounded-xl" />)}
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
          {resumes.map((resume) => (
            <Card key={resume.id} className="flex flex-col">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-primary/10 rounded-md flex-shrink-0">
                    <FileText className="w-5 h-5 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <CardTitle className="text-base truncate" title={resume.filename}>
                      {resume.filename}
                    </CardTitle>
                    <CardDescription className="text-xs mt-0.5">
                      Uploaded {format(new Date(resume.uploadedAt), "MMM d, yyyy")}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex-1 pb-4">
                <div className="bg-muted/50 rounded-md p-3 min-h-[60px]">
                  <ParsedSkillsView parsedSkills={resume.parsedSkills ?? null} />
                </div>
              </CardContent>
              <CardFooter className="pt-0 border-t flex justify-between">
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-xs text-muted-foreground hover:text-destructive"
                  onClick={() => handleDelete(resume.id)}
                  data-testid={`btn-delete-resume-${resume.id}`}
                >
                  <Trash2 className="w-3.5 h-3.5 mr-1" />
                  Delete
                </Button>
                <span className="text-xs text-muted-foreground self-center">Resume #{resume.id}</span>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}