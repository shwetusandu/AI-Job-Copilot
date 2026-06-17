import { useGetDashboardStats } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Send, FileText, Briefcase, Plus, CheckCircle2, XCircle, Clock, MessageSquare, Target } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

const STATUS_COLORS: Record<string, string> = {
  saved: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  applied: "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300",
  interview: "bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300",
  offer: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300",
  rejected: "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300",
};

function getSkillCount(parsedSkills: string | null | undefined): number {
  if (!parsedSkills) return 0;
  try {
    const parsed = JSON.parse(parsedSkills);
    const skills = parsed?.skills ?? parsed?.technicalSkills ?? [];
    return Array.isArray(skills) ? skills.length : 0;
  } catch {
    return 0;
  }
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div>
        <Skeleton className="h-9 w-40 mb-2" />
        <Skeleton className="h-4 w-56" />
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {[1, 2, 3].map((i) => <Skeleton key={i} className="h-52 rounded-xl" />)}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { data: stats, isLoading } = useGetDashboardStats({ query: { queryKey: ["dashboardStats"] } });

  if (isLoading) return <DashboardSkeleton />;

  const hasNoData = !stats || (stats.resumeCount === 0 && stats.jobCount === 0);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Overview</h1>
        <p className="text-muted-foreground mt-1">Your career search at a glance.</p>
      </div>

      {/* Stat Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Applications</CardTitle>
            <Send className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalApplications ?? 0}</div>
            <p className="text-xs text-muted-foreground mt-1">Active job pursuits</p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Interviews</CardTitle>
            <Clock className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.byStatus?.interview ?? 0}</div>
            <p className="text-xs text-muted-foreground mt-1">In progress</p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Offers</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.byStatus?.offer ?? 0}</div>
            <p className="text-xs text-muted-foreground mt-1">Congratulations!</p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Rejections</CardTitle>
            <XCircle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.byStatus?.rejected ?? 0}</div>
            <p className="text-xs text-muted-foreground mt-1">Keep pushing</p>
          </CardContent>
        </Card>
      </div>

      {/* Live Data Sections */}
      <div className="grid gap-4 md:grid-cols-3">
        {/* Recent Resume */}
        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-sm font-medium">Latest Resume</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {stats?.recentResume ? (
              <div className="space-y-3">
                <div>
                  <p className="text-sm font-medium truncate">{stats.recentResume.filename}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {format(new Date(stats.recentResume.uploadedAt), "MMM d, yyyy")}
                  </p>
                </div>
                {getSkillCount(stats.recentResume.parsedSkills) > 0 && (
                  <p className="text-xs text-muted-foreground">
                    <span className="font-semibold text-foreground">{getSkillCount(stats.recentResume.parsedSkills)}</span> skills detected
                  </p>
                )}
                <Link href="/resume">
                  <Button variant="outline" size="sm" className="w-full text-xs">Manage Resumes</Button>
                </Link>
              </div>
            ) : (
              <div className="flex flex-col items-center text-center py-4 gap-3">
                <p className="text-xs text-muted-foreground">No resume uploaded yet.</p>
                <Link href="/resume">
                  <Button size="sm" className="text-xs gap-1">
                    <Plus className="w-3.5 h-3.5" /> Upload Resume
                  </Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Jobs */}
        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-sm font-medium">Recent Jobs</CardTitle>
            <Briefcase className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {stats?.recentJobs && stats.recentJobs.length > 0 ? (
              <div className="space-y-2">
                {stats.recentJobs.map((job) => (
                  <Link key={job.id} href={`/jobs/${job.id}`}>
                    <div className="flex items-center justify-between gap-2 py-1.5 hover:opacity-80 transition-opacity cursor-pointer group">
                      <div className="min-w-0">
                        <p className="text-xs font-medium truncate group-hover:text-primary transition-colors">{job.title}</p>
                        <p className="text-xs text-muted-foreground truncate">{job.company}</p>
                      </div>
                      {job.matchScore != null && (
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <Target className="w-3 h-3 text-muted-foreground" />
                          <span className={`text-xs font-semibold ${job.matchScore >= 80 ? "text-emerald-600" : job.matchScore >= 50 ? "text-amber-600" : "text-red-500"}`}>
                            {job.matchScore}
                          </span>
                        </div>
                      )}
                    </div>
                  </Link>
                ))}
                <Link href="/jobs">
                  <Button variant="outline" size="sm" className="w-full text-xs mt-1">View All Jobs</Button>
                </Link>
              </div>
            ) : (
              <div className="flex flex-col items-center text-center py-4 gap-3">
                <p className="text-xs text-muted-foreground">No jobs saved yet.</p>
                <Link href="/jobs">
                  <Button size="sm" className="text-xs gap-1">
                    <Plus className="w-3.5 h-3.5" /> Add a Job
                  </Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Interview Prep */}
        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="text-sm font-medium">Interview Prep</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {stats?.recentInterviewPreps && stats.recentInterviewPreps.length > 0 ? (
              <div className="space-y-2">
                {stats.recentInterviewPreps.map((prep) => (
                  <div key={prep.id} className="py-1.5">
                    <p className="text-xs font-medium truncate">{prep.jobTitle}</p>
                    <div className="flex items-center justify-between mt-0.5">
                      <p className="text-xs text-muted-foreground truncate">{prep.jobCompany}</p>
                      <p className="text-xs text-muted-foreground flex-shrink-0">{format(new Date(prep.createdAt), "MMM d")}</p>
                    </div>
                  </div>
                ))}
                <Link href="/interview-prep">
                  <Button variant="outline" size="sm" className="w-full text-xs mt-1">View All Sessions</Button>
                </Link>
              </div>
            ) : (
              <div className="flex flex-col items-center text-center py-4 gap-3">
                <p className="text-xs text-muted-foreground">No prep sessions yet.</p>
                <Link href="/interview-prep">
                  <Button size="sm" className="text-xs gap-1">
                    <Plus className="w-3.5 h-3.5" /> Start Prep
                  </Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Application Status Breakdown */}
      {(stats?.totalApplications ?? 0) > 0 && (
        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium">Application Pipeline</CardTitle>
              <Link href="/applications">
                <Button variant="ghost" size="sm" className="text-xs text-muted-foreground">View All</Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-3">
              {Object.entries(stats?.byStatus ?? {}).map(([status, count]) => (
                count > 0 && (
                  <div key={status} className="flex items-center gap-1.5">
                    <Badge className={`text-xs capitalize ${STATUS_COLORS[status]} border-0`}>{status}</Badge>
                    <span className="text-sm font-bold">{count}</span>
                  </div>
                )
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Get Started — only shown when truly empty */}
      {hasNoData && (
        <Card className="bg-indigo-50 border-indigo-100 dark:bg-indigo-950/30 dark:border-indigo-900 shadow-inner">
          <CardHeader>
            <CardTitle className="text-indigo-900 dark:text-indigo-200">Get Started</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-indigo-800 dark:text-indigo-300 text-sm">
              Your workspace is empty. Follow these steps to start applying smarter.
            </p>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="bg-white dark:bg-indigo-950/50 p-4 rounded-lg border border-indigo-100 dark:border-indigo-800 flex flex-col gap-3">
                <div className="font-medium text-sm text-gray-900 dark:text-indigo-100 flex items-center gap-2">
                  <span className="bg-indigo-100 dark:bg-indigo-800 text-indigo-700 dark:text-indigo-200 w-5 h-5 rounded-full flex items-center justify-center text-xs">1</span>
                  Upload Resume
                </div>
                <Link href="/resume" className="w-full mt-auto">
                  <Button variant="outline" className="w-full text-xs">Go to Resumes</Button>
                </Link>
              </div>
              <div className="bg-white dark:bg-indigo-950/50 p-4 rounded-lg border border-indigo-100 dark:border-indigo-800 flex flex-col gap-3 opacity-70">
                <div className="font-medium text-sm text-gray-900 dark:text-indigo-100 flex items-center gap-2">
                  <span className="bg-indigo-100 dark:bg-indigo-800 text-indigo-700 dark:text-indigo-200 w-5 h-5 rounded-full flex items-center justify-center text-xs">2</span>
                  Add a Job
                </div>
                <Button variant="outline" disabled className="w-full text-xs mt-auto">Go to Jobs</Button>
              </div>
              <div className="bg-white dark:bg-indigo-950/50 p-4 rounded-lg border border-indigo-100 dark:border-indigo-800 flex flex-col gap-3 opacity-70">
                <div className="font-medium text-sm text-gray-900 dark:text-indigo-100 flex items-center gap-2">
                  <span className="bg-indigo-100 dark:bg-indigo-800 text-indigo-700 dark:text-indigo-200 w-5 h-5 rounded-full flex items-center justify-center text-xs">3</span>
                  Match & Apply
                </div>
                <Button variant="outline" disabled className="w-full text-xs mt-auto">Analyze</Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
